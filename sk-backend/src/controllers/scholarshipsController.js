const path = require('node:path');
const { uploadDir } = require('../middleware/upload');
const { pool } = require('../config/db');
const { HttpError, asyncHandler, getPage, pageResult, blankToNull, requireFields, uploadUrl } = require('../utils/http');
const { notify, notifyAdmins } = require('../utils/notify');
const { audit } = require('../utils/audit');

// ---------- Scholarship programs (admin manages) ----------
const listScholarships = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT s.*, t.term_name, (SELECT COUNT(*) FROM Scholarship_application a WHERE a.scholarship_id = s.scholarship_id) AS applicants,
       (SELECT COUNT(*) FROM Scholarship_application a WHERE a.scholarship_id = s.scholarship_id AND a.status = 'approved') AS approved_count
     FROM Scholarship s LEFT JOIN Sk_term t ON t.term_id = s.term_id ORDER BY s.scholarship_id DESC`);
  res.json(rows);
});

function fields(b) {
  return [blankToNull(b.term_id), b.name.trim(), blankToNull(b.description), Number(b.slots) || 0, Number(b.amount_per_slot) || 0,
    blankToNull(b.requirements), blankToNull(b.application_deadline)];
}

const createScholarship = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const [r] = await pool.query(
    'INSERT INTO Scholarship (term_id, name, description, slots, amount_per_slot, requirements, application_deadline) VALUES (?, ?, ?, ?, ?, ?, ?)',
    fields(req.body));
  await audit(req.user.user_id, 'scholarship.create', 'Scholarship', r.insertId, req.body.name);
  res.status(201).json({ scholarship_id: r.insertId });
});

const updateScholarship = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const [r] = await pool.query(
    `UPDATE Scholarship SET term_id=?, name=?, description=?, slots=?, amount_per_slot=?, requirements=?, application_deadline=?,
       status = COALESCE(?, status) WHERE scholarship_id = ?`,
    [...fields(req.body), ['open', 'closed'].includes(req.body.status) ? req.body.status : null, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Scholarship not found.');
  res.json({ message: 'Scholarship updated.' });
});

// ---------- Applications ----------
// POST /api/scholarships/:id/apply  (youth) — multipart: document (optional)
const apply = asyncHandler(async (req, res) => {
  if (!req.user.youth_id) throw new HttpError(403, 'No youth profile is linked to this account.');
  const [[s]] = await pool.query('SELECT * FROM Scholarship WHERE scholarship_id = ?', [req.params.id]);
  if (!s) throw new HttpError(404, 'Scholarship not found.');
  if (s.status !== 'open') throw new HttpError(409, 'This scholarship is no longer accepting applications.');
  const [[dup]] = await pool.query('SELECT application_id FROM Scholarship_application WHERE scholarship_id = ? AND youth_id = ?', [req.params.id, req.user.youth_id]);
  if (dup) throw new HttpError(409, 'You already applied for this scholarship.');
  const [r] = await pool.query('INSERT INTO Scholarship_application (scholarship_id, youth_id, document_path) VALUES (?, ?, ?)',
    [req.params.id, req.user.youth_id, uploadUrl(req.file)]);
  await notifyAdmins({ title: 'New scholarship application', message: `${req.user.full_name} applied for "${s.name}".`, type: 'scholarship', link: '/scholarships' });
  res.status(201).json({ application_id: r.insertId });
});

// GET /api/scholarships/mine (youth)
const myApplications = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, s.name AS scholarship_name, s.amount_per_slot FROM Scholarship_application a
     JOIN Scholarship s ON s.scholarship_id = a.scholarship_id WHERE a.youth_id = ? ORDER BY a.application_id DESC`, [req.user.youth_id || 0]);
  res.json(rows);
});

// GET /api/scholarships/:id/applications (admin)
const listApplications = asyncHandler(async (req, res) => {
  const pg = getPage(req); const q = req.query; const where = ['a.scholarship_id = ?']; const params = [req.params.id];
  if (q.status) { where.push('a.status = ?'); params.push(q.status); }
  const W = `WHERE ${where.join(' AND ')}`;
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Scholarship_application a ${W}`, params);
  const [rows] = await pool.query(
    `SELECT a.*, y.full_name, y.purok_sitio, y.contact_number FROM Scholarship_application a
     JOIN Youth_profile y ON y.youth_id = a.youth_id ${W} ORDER BY (a.status='pending') DESC, a.application_id DESC LIMIT ? OFFSET ?`,
    [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

const downloadApplicationDocument = asyncHandler(async (req, res, next) => {
  const [[record]] = await pool.query(
    "SELECT document_path FROM Scholarship_application WHERE application_id=? AND (? <> 'youth' OR youth_id=?)",
    [req.params.id, req.user.role, req.user.youth_id ?? null]);
  if (!record?.document_path) throw new HttpError(404, 'Application document not found.');
  const filename = path.basename(record.document_path);
  res.set('Cache-Control', 'private, no-store');
  res.download(path.join(uploadDir, filename), `application-${req.params.id}${path.extname(filename)}`, (err) => {
    if (err) next(err.status === 404 ? new HttpError(404, 'Application document not found.') : err);
  });
});

// PATCH /api/scholarships/applications/:id  { status, remarks? }
const reviewApplication = asyncHandler(async (req, res) => {
  const { status, remarks } = req.body;
  if (!['approved', 'rejected', 'disbursed'].includes(status)) throw new HttpError(400, 'Invalid status.');
  const [[a]] = await pool.query(
    `SELECT a.*, y.user_id, s.name AS scholarship_name FROM Scholarship_application a
     JOIN Youth_profile y ON y.youth_id = a.youth_id JOIN Scholarship s ON s.scholarship_id = a.scholarship_id WHERE a.application_id = ?`, [req.params.id]);
  if (!a) throw new HttpError(404, 'Application not found.');
  await pool.query('UPDATE Scholarship_application SET status=?, remarks=?, reviewed_by=?, reviewed_at=NOW() WHERE application_id=?',
    [status, blankToNull(remarks), req.user.user_id, req.params.id]);
  if (a.user_id) await notify(a.user_id, { title: `Scholarship application ${status}`, message: a.scholarship_name, type: 'scholarship', link: '/scholarships' });
  await audit(req.user.user_id, 'scholarship_application.review', 'Scholarship_application', Number(req.params.id), status);
  res.json({ message: `Application ${status}.` });
});

module.exports = { listScholarships, createScholarship, updateScholarship, apply, myApplications, listApplications, reviewApplication, downloadApplicationDocument };
