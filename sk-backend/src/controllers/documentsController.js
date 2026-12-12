const { pool, withTx } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require('../utils/http');
const { notify, notifyAdmins } = require('../utils/notify');
const { planUpdate, pickupMessage } = require('../utils/pickup');
const { audit } = require('../utils/audit');

const DOC_TYPES = ['Certificate of Indigency', 'Certificate of Residency', 'Good Moral Certificate', 'SK Clearance', 'Barangay ID Endorsement', 'Other'];

const REQUEST_SELECT = `
  SELECT r.*, y.full_name, y.purok_sitio, y.contact_number, u.full_name AS released_by_name
  FROM Document_request r JOIN Youth_profile y ON y.youth_id = r.youth_id LEFT JOIN Users u ON u.user_id = r.released_by`;

// POST /api/documents (youth)
const createRequest = asyncHandler(async (req, res) => {
  if (!req.user.youth_id) throw new HttpError(403, 'No youth profile is linked to this account.');
  requireFields(req.body, ['document_type']);
  if (!DOC_TYPES.includes(req.body.document_type)) throw new HttpError(400, 'Invalid document type.');
  const requestId = await withTx(async (conn) => {
    const [record] = await conn.query('INSERT INTO Document_request (youth_id, document_type, purpose) VALUES (?, ?, ?)',
      [req.user.youth_id, req.body.document_type, blankToNull(req.body.purpose)]);
    await conn.query(
      "INSERT INTO Document_request_history (request_id, status, recorded_at) SELECT request_id, status, requested_at FROM Document_request WHERE request_id = ?",
      [record.insertId]);
    return record.insertId;
  });
  await notifyAdmins({ title: 'New document request', message: `${req.user.full_name} requested a ${req.body.document_type}.`, type: 'document', link: '/documents' });
  res.status(201).json({ request_id: requestId });
});

// GET /api/documents/mine (youth)
const myRequests = asyncHandler(async (req, res) => {
  const youthId = req.user.youth_id || 0;
  const [rows] = await pool.query('SELECT * FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC', [youthId]);
  const [history] = await pool.query(
    `SELECT h.request_id, h.status, h.recorded_at
     FROM Document_request_history h JOIN Document_request r ON r.request_id = h.request_id
     WHERE r.youth_id = ? ORDER BY h.history_id`, [youthId]);
  const byRequest = new Map();
  for (const item of history) {
    if (!byRequest.has(item.request_id)) byRequest.set(item.request_id, []);
    byRequest.get(item.request_id).push(item);
  }
  res.json(rows.map((record) => ({
    ...record,
    history: byRequest.get(record.request_id) || [{ status: 'pending', recorded_at: record.requested_at }],
  })));
});

// GET /api/documents (admin)
const listRequests = asyncHandler(async (req, res) => {
  const pg = getPage(req); const q = req.query; const where = []; const params = [];
  if (q.status) { where.push('r.status = ?'); params.push(q.status); }
  if (q.search) { where.push('y.full_name LIKE ?'); params.push(`%${q.search}%`); }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Document_request r JOIN Youth_profile y ON y.youth_id = r.youth_id ${W}`, params);
  const [rows] = await pool.query(`${REQUEST_SELECT} ${W} ORDER BY (r.status='pending') DESC, r.request_id DESC LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

// Confirm the transition under a row lock so two officials cannot release twice.
const updateRequest = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const record = await withTx(async (conn) => {
    const [[row]] = await conn.query(
      'SELECT req.*, y.user_id FROM Document_request req JOIN Youth_profile y ON y.youth_id = req.youth_id WHERE req.request_id = ? FOR UPDATE',
      [req.params.id]);
    if (!row) throw new HttpError(404, 'Request not found.');
    const plan = planUpdate(row, req.body);
    const released = status === 'released';
    const sameStatus = row.status === status;
    if (sameStatus && plan.at === row.pickup_at && plan.place === row.pickup_location && (plan.remarks || '') === (row.remarks || '')) {
      throw new HttpError(400, 'Change the schedule or note before sending an update.');
    }
    await conn.query(`UPDATE Document_request SET status=?, remarks=?, pickup_at=?, pickup_location=?,
      released_by=?, released_at=CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE NULL END WHERE request_id=?`,
      [status, plan.remarks || null, plan.at, plan.place, released ? req.user.user_id : null, released, row.request_id]);
    if (row.user_id) await notify(row.user_id, pickupMessage(row, status, plan), conn);
    if (!sameStatus) {
      await conn.query(
        `INSERT INTO Document_request_history (request_id, status, recorded_at)
         SELECT ?, 'pending', ? WHERE NOT EXISTS (SELECT 1 FROM Document_request_history WHERE request_id = ?)`,
        [row.request_id, row.requested_at, row.request_id]);
      await conn.query('INSERT INTO Document_request_history (request_id, status) VALUES (?, ?)', [row.request_id, status]);
    }
    return { notified: !!row.user_id };
  });
  await audit(req.user.user_id, 'document_request.update', 'Document_request', Number(req.params.id), status);
  res.json(record);
});

module.exports = { createRequest, myRequests, listRequests, updateRequest, DOC_TYPES };
