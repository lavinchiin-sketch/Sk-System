// Katipunan ng Kabataan (KK) youth registry. A youth profile can exist as
// census data alone (no login) or be upgraded with a login account for self-service
// (document requests, scholarship applications, event sign-ins).
const { pool, withTx } = require('../config/db');
const { hash, generatePassword } = require('../utils/password');
const { HttpError, asyncHandler, getPage, pageResult, isAccountEmail, blankToNull, requireFields } = require('../utils/http');
const { audit } = require('../utils/audit');

const YOUTH_SELECT = `
  SELECT y.*, u.email AS login_email, u.is_active AS account_active,
         (SELECT COUNT(*) FROM Event_attendance a WHERE a.youth_id = y.youth_id) AS events_attended,
         (SELECT COUNT(*) FROM Document_request d WHERE d.youth_id = y.youth_id AND d.status = 'pending') AS pending_requests
  FROM Youth_profile y LEFT JOIN Users u ON u.user_id = y.user_id`;

function calcAge(birthdate) {
  if (!birthdate) return null;
  const b = new Date(birthdate); const t = new Date();
  let age = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) age--;
  return age;
}

const listYouth = asyncHandler(async (req, res) => {
  const pg = getPage(req);
  const q = req.query; const where = []; const params = [];
  if (q.search) { where.push('(y.full_name LIKE ? OR y.contact_number LIKE ? OR y.email LIKE ?)'); params.push(...Array(3).fill(`%${q.search}%`)); }
  if (q.classification) { where.push('y.youth_classification = ?'); params.push(q.classification); }
  if (q.purok_sitio) { where.push('y.purok_sitio = ?'); params.push(q.purok_sitio); }
  if (q.sex) { where.push('y.sex = ?'); params.push(q.sex); }
  if (q.status) { where.push('y.status = ?'); params.push(q.status); }
  if (q.has_account === '1') where.push('y.user_id IS NOT NULL');
  if (q.has_account === '0') where.push('y.user_id IS NULL');
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM Youth_profile y ${W}`, params);
  const [rows] = await pool.query(`${YOUTH_SELECT} ${W} ORDER BY y.full_name LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

const getYouth = asyncHandler(async (req, res) => {
  const [[y]] = await pool.query(`${YOUTH_SELECT} WHERE y.youth_id = ?`, [req.params.id]);
  if (!y) throw new HttpError(404, 'Youth profile not found.');
  const [applications] = await pool.query(
    `SELECT a.*, s.name AS scholarship_name FROM Scholarship_application a JOIN Scholarship s ON s.scholarship_id = a.scholarship_id WHERE a.youth_id = ? ORDER BY a.application_id DESC`, [y.youth_id]);
  const [requests] = await pool.query('SELECT * FROM Document_request WHERE youth_id = ? ORDER BY request_id DESC', [y.youth_id]);
  res.json({ ...y, applications, document_requests: requests });
});

// GET /api/youth/me — the logged-in youth's own profile
const getMe = asyncHandler(async (req, res) => {
  if (!req.user.youth_id) throw new HttpError(404, 'No youth profile is linked to this account.');
  const [[y]] = await pool.query(`${YOUTH_SELECT} WHERE y.youth_id = ?`, [req.user.youth_id]);
  res.json(y);
});

function youthFields(b) {
  // The birthdate is the source of truth: age is recomputed from it whenever it is given.
  const age = b.birthdate ? calcAge(String(b.birthdate).slice(0, 10)) : (b.age ? Number(b.age) : null);
  return [b.full_name.trim(), blankToNull(b.birthdate), age, b.sex || null, b.civil_status || 'Single',
    blankToNull(b.purok_sitio), blankToNull(b.contact_number), blankToNull(b.email),
    b.youth_classification || 'In-School Youth', b.educational_attainment || 'High School',
    !!b.is_registered_sk_voter, !!b.is_registered_national_voter, !!b.has_voted_last_election, !!b.attended_kk_assembly];
}

const createYouth = asyncHandler(async (req, res) => {
  requireFields(req.body, ['full_name']);
  const [r] = await pool.query(
    `INSERT INTO Youth_profile (full_name, birthdate, age, sex, civil_status, purok_sitio, contact_number, email,
       youth_classification, educational_attainment, is_registered_sk_voter, is_registered_national_voter, has_voted_last_election, attended_kk_assembly, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...youthFields(req.body), req.user.user_id]);
  await audit(req.user.user_id, 'youth.create', 'Youth_profile', r.insertId, req.body.full_name);
  res.status(201).json({ youth_id: r.insertId });
});

// POST /api/youth/import — bulk add from a pasted list (same pattern as the OJT system's student import)
const importYouth = asyncHandler(async (req, res) => {
  const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
  if (!rows.length) throw new HttpError(400, 'No rows to import.');
  if (rows.length > 200) throw new HttpError(400, 'Send at most 200 rows per request.');
  const created = []; const skipped = [];
  for (const [i, row] of rows.entries()) {
    try {
      if (!row.full_name) throw new HttpError(400, 'Missing name.');
      const [r] = await pool.query(
        `INSERT INTO Youth_profile (full_name, birthdate, age, sex, purok_sitio, contact_number, youth_classification, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [row.full_name.trim(), blankToNull(row.birthdate), row.age ? Number(row.age) : calcAge(row.birthdate), row.sex || null,
         blankToNull(row.purok_sitio), blankToNull(row.contact_number), row.youth_classification || 'In-School Youth', req.user.user_id]);
      created.push({ youth_id: r.insertId, full_name: row.full_name });
    } catch (e) {
      skipped.push({ index: row._row ?? i, full_name: row.full_name, reason: e.message });
    }
  }
  if (created.length) await audit(req.user.user_id, 'youth.import', 'Youth_profile', null, `${created.length} created, ${skipped.length} skipped`);
  res.status(201).json({ created, skipped });
});

const updateYouth = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[y]] = await pool.query('SELECT youth_id FROM Youth_profile WHERE youth_id = ?', [id]);
  if (!y) throw new HttpError(404, 'Youth profile not found.');
  requireFields(req.body, ['full_name']);
  await pool.query(
    `UPDATE Youth_profile SET full_name=?, birthdate=?, age=?, sex=?, civil_status=?, purok_sitio=?, contact_number=?, email=?,
       youth_classification=?, educational_attainment=?, is_registered_sk_voter=?, is_registered_national_voter=?, has_voted_last_election=?, attended_kk_assembly=?
     WHERE youth_id = ?`, [...youthFields(req.body), id]);
  await audit(req.user.user_id, 'youth.update', 'Youth_profile', id, req.body.full_name);
  res.json({ message: 'Profile updated.' });
});

const setYouthStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'inactive'].includes(status)) throw new HttpError(400, 'Invalid status.');
  const [r] = await pool.query('UPDATE Youth_profile SET status = ? WHERE youth_id = ?', [status, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Youth profile not found.');
  res.json({ message: 'Status updated.' });
});

async function createYouthAccount(conn, id, credentials, createdBy) {
  const [[y]] = await conn.query('SELECT * FROM Youth_profile WHERE youth_id = ? FOR UPDATE', [id]);
  if (!y) throw new HttpError(404, 'Youth profile not found.');
  if (y.user_id) throw new HttpError(409, 'This youth already has a login account.');
  const email = String(credentials.email || y.email || '').trim().toLowerCase();
  if (!isAccountEmail(email)) throw new HttpError(400, 'Enter a valid email for this account.');
  const [dup] = await conn.query('SELECT user_id FROM Users WHERE email = ?', [email]);
  if (dup.length) throw new HttpError(409, `An account with ${email} already exists.`);
  const temp = credentials.password || generatePassword();
  const [u] = await conn.query(
    `INSERT INTO Users (full_name, email, phone_number, password, role, must_change_password, created_by)
     VALUES (?, ?, ?, ?, 'youth', TRUE, ?)`, [y.full_name, email, y.contact_number, await hash(temp), createdBy]);
  await conn.query('UPDATE Youth_profile SET user_id = ?, email = ? WHERE youth_id = ?', [u.insertId, email, id]);
  return { user_id: u.insertId, email, temp_password: temp };
}

// POST /api/youth/:id/create-account — give this youth a login (self-service access)
const createAccountForYouth = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const out = await withTx((conn) => createYouthAccount(conn, id, req.body, req.user.user_id));
  await audit(req.user.user_id, 'youth.create_account', 'Youth_profile', id, out.email);
  res.status(201).json(out);
});

const listPuroks = asyncHandler(async (req, res) => {
  const [rows] = await pool.query("SELECT DISTINCT purok_sitio FROM Youth_profile WHERE purok_sitio IS NOT NULL AND purok_sitio <> '' ORDER BY purok_sitio");
  res.json(rows.map((r) => r.purok_sitio));
});

module.exports = { listYouth, getYouth, getMe, createYouth, importYouth, updateYouth, setYouthStatus, createAccountForYouth, createYouthAccount, listPuroks };
