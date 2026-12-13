const { pool, withTx } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult } = require('../utils/http');
const { notify, notifyAdmins } = require('../utils/notify');
const { planUpdate, pickupMessage } = require('../utils/pickup');
const { audit } = require('../utils/audit');

const { INDIGENCY, DOC_TYPES, validateRequest, validatePolicy, filingStatus, reviewStatus } = require('../utils/documentFees');

const feePolicies = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT document_type, is_free, revision FROM Document_fee_policy ORDER BY document_type');
  res.set('Cache-Control', 'no-store').json(rows.map(row => ({ ...row, is_free: row.document_type === INDIGENCY || !!row.is_free })));
});

const updateFeePolicy = asyncHandler(async (req, res) => {
  validatePolicy(req.body);
  const { document_type, is_free, revision } = req.body;
  await withTx(async conn => {
    const [change] = await conn.query(
      'UPDATE Document_fee_policy SET is_free=?, revision=revision+1 WHERE document_type=? AND revision=? AND is_free<>?',
      [is_free, document_type, revision, is_free]);
    if (!change.affectedRows) throw new HttpError(409, 'This policy changed. Review the latest list.');
    await conn.query(
      'INSERT INTO Audit_log (user_id, action, entity, details) VALUES (?, ?, ?, ?)',
      [req.user.user_id, 'document_fee.update', 'Document_fee_policy', document_type + ' · ' + (is_free ? 'free' : 'unconfirmed')]);
  });
  res.json({ document_type, is_free, revision:revision + 1 });
});

const REQUEST_SELECT = `
  SELECT r.*, y.full_name, y.purok_sitio, u.full_name AS released_by_name, receiver.full_name AS received_by_name
  FROM Document_request r JOIN Youth_profile y ON y.youth_id = r.youth_id LEFT JOIN Users u ON u.user_id = r.released_by
  LEFT JOIN Users receiver ON receiver.user_id = r.barangay_received_by`;

// POST /api/documents (youth)
const createRequest = asyncHandler(async (req, res) => {
  if (!req.user.youth_id) throw new HttpError(403, 'No youth profile is linked to this account.');
  const purpose = validateRequest(req.body);
  const { document_type, policy_revision } = req.body;
  const result = await withTx(async (conn) => {
    let fee = 'unconfirmed';
    if (document_type !== 'Other') {
      const [[policy]] = await conn.query('SELECT is_free, revision FROM Document_fee_policy WHERE document_type=? FOR UPDATE', [document_type]);
      fee = filingStatus(policy, policy_revision);
      if (document_type === INDIGENCY) fee = 'free';
    }
    const [record] = await conn.query('INSERT INTO Document_request (youth_id, document_type, purpose, fee_status) VALUES (?, ?, ?, ?)',
      [req.user.youth_id, document_type, purpose, fee]);
    await conn.query(
      "INSERT INTO Document_request_history (request_id, status, recorded_at) SELECT request_id, status, requested_at FROM Document_request WHERE request_id = ?",
      [record.insertId]);
    await notifyAdmins({ title: 'New document request', message: `${req.user.full_name} requested ${document_type}.`,
      type: 'document', link: '/documents' }, conn);
    return { request_id:record.insertId, fee_status:fee };
  });
  res.status(201).json(result);
});

// GET /api/documents/mine (youth)
const myRequests = asyncHandler(async (req, res) => {
  const youthId = req.user.youth_id || 0;
  const [rows] = await pool.query(`SELECT request_id, document_type, purpose, status, remarks, requested_at, released_at, pickup_at, pickup_location,
      fee_status, barangay_received_at FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC`, [youthId]);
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
    const [[official]] = await conn.query(
      "SELECT official_id FROM Sk_official WHERE user_id=? AND status='active' FOR UPDATE", [req.user.user_id]);
    if (!official) throw new HttpError(403, 'Only an active SK official may process document requests.');
    const [[row]] = await conn.query(
      'SELECT req.*, y.user_id FROM Document_request req JOIN Youth_profile y ON y.youth_id = req.youth_id WHERE req.request_id = ? FOR UPDATE',
      [req.params.id]);
    if (!row) throw new HttpError(404, 'Request not found.');
    const plan = planUpdate(row, req.body);
    const fee = reviewStatus(row, req.body);
    const confirmed = fee === 'free' && row.fee_status !== 'free';
    const released = status === 'released';
    const sameStatus = row.status === status;
    if (sameStatus && !confirmed && plan.at === row.pickup_at && plan.place === row.pickup_location && (plan.remarks || '') === (row.remarks || '')) {
      throw new HttpError(400, 'Change the schedule or note before sending an update.');
    }
    await conn.query(`UPDATE Document_request SET status=?, remarks=?, pickup_at=?, pickup_location=?, fee_status=?,
      released_by=?, released_at=CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE NULL END WHERE request_id=?`,
      [status, plan.remarks || null, plan.at, plan.place, fee, released ? req.user.user_id : null, released, row.request_id]);
    if (req.body.barangay_received === true) {
      await conn.query('UPDATE Document_request SET barangay_received_at=CURRENT_TIMESTAMP, barangay_received_by=? WHERE request_id=?',
        [req.user.user_id, row.request_id]);
      await conn.query('INSERT INTO Audit_log (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)',
        [req.user.user_id, 'document_request.received', 'Document_request', row.request_id, 'SK confirmed receipt from barangay']);
    }
    if (row.user_id) await notify(row.user_id, pickupMessage({ ...row, fee_status:fee }, status, plan), conn);
    if (!sameStatus) {
      await conn.query(
        `INSERT INTO Document_request_history (request_id, status, recorded_at)
         SELECT ?, 'pending', ? WHERE NOT EXISTS (SELECT 1 FROM Document_request_history WHERE request_id = ?)`,
        [row.request_id, row.requested_at, row.request_id]);
      await conn.query('INSERT INTO Document_request_history (request_id, status) VALUES (?, ?)', [row.request_id, status]);
    }
    if (confirmed) {
      await conn.query('INSERT INTO Audit_log (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)',
        [req.user.user_id, 'document_fee.confirm', 'Document_request', row.request_id, 'No fee']);
    }
    return { notified: !!row.user_id, fee_status:fee };
  });
  await audit(req.user.user_id, 'document_request.update', 'Document_request', Number(req.params.id), status);
  res.json(record);
});

module.exports = { feePolicies, updateFeePolicy, createRequest, myRequests, listRequests, updateRequest, DOC_TYPES };
