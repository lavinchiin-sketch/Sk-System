const { pool } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields } = require('../utils/http');
const { notify, notifyAdmins } = require('../utils/notify');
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
  const [r] = await pool.query('INSERT INTO Document_request (youth_id, document_type, purpose) VALUES (?, ?, ?)',
    [req.user.youth_id, req.body.document_type, blankToNull(req.body.purpose)]);
  await notifyAdmins({ title: 'New document request', message: `${req.user.full_name} requested a ${req.body.document_type}.`, type: 'document', link: '/documents' });
  res.status(201).json({ request_id: r.insertId });
});

// GET /api/documents/mine (youth)
const myRequests = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC', [req.user.youth_id || 0]);
  res.json(rows);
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

// PATCH /api/documents/:id  { status, remarks? }
const updateRequest = asyncHandler(async (req, res) => {
  const { status, remarks } = req.body;
  if (!['processing', 'ready', 'released', 'rejected'].includes(status)) throw new HttpError(400, 'Invalid status.');
  if (status === 'rejected' && !String(remarks || '').trim()) throw new HttpError(400, 'Explain why the request was rejected.');
  const [[r]] = await pool.query('SELECT req.*, y.user_id FROM Document_request req JOIN Youth_profile y ON y.youth_id = req.youth_id WHERE req.request_id = ?', [req.params.id]);
  if (!r) throw new HttpError(404, 'Request not found.');
  const released = status === 'released';
  await pool.query('UPDATE Document_request SET status=?, remarks=?, released_by=?, released_at=? WHERE request_id=?',
    [status, blankToNull(remarks), released ? req.user.user_id : null, released ? new Date() : null, req.params.id]);
  if (r.user_id) await notify(r.user_id, { title: `Document request ${status}`, message: r.document_type, type: 'document', link: '/documents' });
  await audit(req.user.user_id, 'document_request.update', 'Document_request', Number(req.params.id), status);
  res.json({ message: 'Request updated.' });
});

module.exports = { createRequest, myRequests, listRequests, updateRequest, DOC_TYPES };
