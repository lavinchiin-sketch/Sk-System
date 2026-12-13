const path = require('node:path');
const { pool, withTx, isPostgres } = require('../config/db');
const { downloadFile } = require('../middleware/fileStore');
const { HttpError, asyncHandler, getPage, pageResult } = require('../utils/http');
const { notify } = require('../utils/notify');
const { delivery, response } = require('../utils/delivery');

const recipients = asyncHandler(async (req,res) => {
  const [rows] = await pool.query("SELECT user_id,full_name FROM Users WHERE role='barangay' AND is_active=TRUE ORDER BY full_name,user_id");
  res.json(rows);
});

const list = asyncHandler(async (req,res) => {
  const page = getPage(req);
  const inbox = req.user.role === 'barangay';
  const scope = inbox ? 'd.recipient_id=?' : '1=1';
  const params = inbox ? [req.user.user_id] : [];
  const [counts] = await pool.query(`SELECT d.status,COUNT(*) AS total FROM Record_delivery d WHERE ${scope} GROUP BY d.status`, params);
  const stats = Object.fromEntries(counts.map(row => [row.status,Number(row.total)]));
  const status = req.query.status;
  if (status && !['sent','received','returned','logged'].includes(status)) throw new HttpError(400,'Invalid delivery status.');
  const total = status ? stats[status] || 0 : Object.values(stats).reduce((a,b) => a+b,0);
  if (status) params.push(status);
  const [rows] = await pool.query(`
    SELECT d.delivery_id,d.record_id,d.destination,d.status,d.note,d.sent_at,d.responded_at,d.reply,d.activity_date,d.reference_text,
      r.title,r.record_type,r.record_date,s.full_name AS sender,u.full_name AS recipient,
      ${isPostgres ? "split_part(r.file_path, '.', -1)" : "SUBSTRING_INDEX(r.file_path, '.', -1)"} AS file_extension
    FROM Record_delivery d JOIN Sk_record r ON r.record_id=d.record_id JOIN Users s ON s.user_id=d.sender_id
    LEFT JOIN Users u ON u.user_id=d.recipient_id
    WHERE ${scope}${status ? ' AND d.status=?' : ''}
    ORDER BY COALESCE(d.responded_at,d.sent_at) DESC,d.delivery_id DESC LIMIT ? OFFSET ?`, [...params,page.limit,page.offset]);
  res.json({...pageResult(rows,total,page),stats});
});

async function log(conn,user,id,status) {
  await conn.query('INSERT INTO Audit_log (user_id,action,entity,entity_id) VALUES (?,?,?,?)',
    [user,'delivery.'+status,'Record_delivery',id]);
}

const create = asyncHandler(async (req,res) => {
  const { record_id, destination } = req.body;
  const { recipient, status, note, date, reference } = delivery(req.body);
  const id = await withTx(async conn => {
    const [[file]] = await conn.query('SELECT record_id,title FROM Sk_record WHERE record_id=? FOR UPDATE',[record_id]);
    if (!file) throw new HttpError(404,'The original record is unavailable.');
    if (recipient) {
      const [[active]] = await conn.query("SELECT user_id FROM Users WHERE user_id=? AND role='barangay' AND is_active=TRUE FOR UPDATE",[recipient]);
      if (!active) throw new HttpError(400,'Select an active barangay receiving officer.');
      const [[prior]] = await conn.query("SELECT status FROM Record_delivery WHERE record_id=? AND recipient_id=? ORDER BY delivery_id DESC LIMIT 1 FOR UPDATE",[record_id,recipient]);
      if (prior && prior.status !== 'returned') throw new HttpError(409,'This file has already been sent to that recipient. Check the transmittal log.');
    }
    const [row] = await conn.query(`INSERT INTO Record_delivery
      (record_id,sender_id,recipient_id,destination,note,status,activity_date,reference_text) VALUES (?,?,?,?,?,?,?,?)`,
      [record_id,req.user.user_id,recipient,destination,note,status,date,reference]);
    const id = row.insertId;
    if (recipient) await notify(recipient,{ title:'New SK transmittal #'+id, message:file.title, type:'record', link:'/dashboard' },conn);
    await log(conn,req.user.user_id,id,status);
    return id;
  });
  res.status(201).json({ delivery_id:id, status });
});

const respond = asyncHandler(async (req,res) => {
  const reply = response(req.body);
  const { status } = req.body;
  await withTx(async conn => {
    const [[row]] = await conn.query('SELECT delivery_id,sender_id,status FROM Record_delivery WHERE delivery_id=? AND recipient_id=? FOR UPDATE',
      [req.params.id,req.user.user_id]);
    if (!row) throw new HttpError(404,'Delivery not found.');
    if (row.status !== 'sent') throw new HttpError(409,'A response has already been recorded.');
    await conn.query('UPDATE Record_delivery SET status=?,reply=?,responded_at=CURRENT_TIMESTAMP WHERE delivery_id=?',[status,reply,row.delivery_id]);
    await notify(row.sender_id,{title:'Transmittal #'+row.delivery_id+' · '+status, message:reply || 'Receipt acknowledged by the barangay.', type:'record', link:'/deliveries'},conn);
    await log(conn,req.user.user_id,row.delivery_id,status);
  });
  res.json({status});
});

const download = asyncHandler(async (req,res,next) => {
  const [[file]] = await pool.query(`SELECT r.file_path,d.delivery_id FROM Record_delivery d JOIN Sk_record r ON r.record_id=d.record_id
    WHERE d.delivery_id=? AND d.recipient_id=?`,[req.params.id,req.user.user_id]);
  if (!file) throw new HttpError(404,'Delivery not found.');
  res.set('Cache-Control','private, no-store');
  await downloadFile(res,path.basename(file.file_path),'SK-'+file.delivery_id+path.extname(file.file_path),next);
});

module.exports = { recipients, list, create, respond, download };
