const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const { uploadDir } = require('../middleware/upload');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields, uploadUrl } = require('../utils/http');
const { audit } = require('../utils/audit');

const TYPES = ['Resolution', 'Meeting Minutes', 'CBYDP', 'ABYIP', 'Annual Budget', 'Accomplishment Report', 'Other'];

const list = asyncHandler(async (req, res) => {
  const pg = getPage(req); const { search, type } = req.query; const where = []; const params = [];
  if (type) { where.push('r.record_type=?'); params.push(type); }
  if (search) { where.push('(r.title LIKE ? OR r.description LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Sk_record r ${W}`, params);
  const [rows] = await pool.query(`SELECT r.*,t.term_name,u.full_name AS uploaded_by_name FROM Sk_record r
    LEFT JOIN Sk_term t ON t.term_id=r.term_id LEFT JOIN Users u ON u.user_id=r.uploaded_by
    ${W} ORDER BY r.record_date DESC,r.record_id DESC LIMIT ? OFFSET ?`, [...params,pg.limit,pg.offset]);
  res.json(pageResult(rows,total,pg));
});

const create = asyncHandler(async (req,res) => {
  requireFields(req.body,['title','record_type']);
  if (!TYPES.includes(req.body.record_type)) throw new HttpError(400,'Choose a valid record category.');
  if (!req.file) throw new HttpError(400,'Choose a file to upload.');
  const [r] = await pool.query(`INSERT INTO Sk_record (term_id,title,record_type,description,record_date,file_path,uploaded_by)
    VALUES (?,?,?,?,?,?,?)`, [req.body.term_id || null,req.body.title.trim(),req.body.record_type,blankToNull(req.body.description),blankToNull(req.body.record_date),uploadUrl(req.file),req.user.user_id]);
  await audit(req.user.user_id,'record.create','Sk_record',r.insertId,req.body.title);
  res.status(201).json({record_id:r.insertId});
});

const remove = asyncHandler(async (req,res) => {
  const [[record]] = await pool.query('SELECT * FROM Sk_record WHERE record_id=?',[req.params.id]);
  if (!record) throw new HttpError(404,'Record not found.');
  await pool.query('DELETE FROM Sk_record WHERE record_id=?',[record.record_id]);
  const filename = path.basename(record.file_path || '');
  if (filename) await fs.promises.unlink(path.join(uploadDir,filename)).catch((e) => { if (e.code !== 'ENOENT') throw e; });
  await audit(req.user.user_id,'record.delete','Sk_record',Number(req.params.id),record.title);
  res.json({message:'Record removed.'});
});

module.exports = { list, create, remove, TYPES };
