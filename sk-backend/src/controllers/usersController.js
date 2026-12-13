// super_admin: manage SK official, youth, and admin accounts.
const { pool, withTx } = require('../config/db');
const { hash, generatePassword } = require('../utils/password');
const { HttpError, asyncHandler, getPage, pageResult, isAccountEmail, DEMO_EMAIL_SUFFIX, blankToNull, requireFields } = require('../utils/http');
const { audit } = require('../utils/audit');
const { createYouthAccount } = require('./youthController');

async function createOfficialAccount(conn, { full_name, email, phone_number, term_id, position, committee, purok_sitio, password }, createdBy) {
  const em = String(email).trim().toLowerCase();
  if (!isAccountEmail(em)) throw new HttpError(400, 'Enter a valid email.');
  const [dup] = await conn.query('SELECT user_id FROM Users WHERE email = ?', [em]);
  if (dup.length) throw new HttpError(409, `An account with ${em} already exists.`);
  const temp = password || generatePassword();
  const [u] = await conn.query(
    `INSERT INTO Users (full_name, email, phone_number, password, role, must_change_password, created_by)
     VALUES (?, ?, ?, ?, 'sk_official', TRUE, ?)`, [full_name.trim(), em, blankToNull(phone_number), await hash(temp), createdBy || null]);
  const [o] = await conn.query(
    'INSERT INTO Sk_official (user_id, term_id, position, committee, purok_sitio, date_assumed) VALUES (?, ?, ?, ?, ?, CURRENT_DATE)',
    [u.insertId, term_id || null, position || 'SK Kagawad', blankToNull(committee), blankToNull(purok_sitio)]);
  return { user_id: u.insertId, official_id: o.insertId, email: em, temp_password: temp };
}

const createOfficial = asyncHandler(async (req, res) => {
  requireFields(req.body, ['full_name', 'email']);
  const out = await withTx((conn) => createOfficialAccount(conn, req.body, req.user.user_id));
  await audit(req.user.user_id, 'official.create', 'Sk_official', out.official_id, req.body.email);
  res.status(201).json(out);
});

const createMemberAccounts = (includeAdmin) => asyncHandler(async (req, res) => {
  const { official, youth, administrator } = req.body;
  requireFields(official || {}, ['full_name', 'email']);
  requireFields(youth || {}, ['youth_id', 'email']);
  if (includeAdmin) requireFields(administrator || {}, ['full_name', 'email']);
  const admin = req.user.user_id;
  const accounts = await withTx(async (conn) => {
    const staffAccount = await createOfficialAccount(conn, {
      full_name: official.full_name, email: official.email, position: 'SK Member',
    }, admin);
    const youthAccount = await createYouthAccount(conn, youth.youth_id, { email: youth.email }, admin);
    const accounts = { official: staffAccount, youth: youthAccount };
    if (includeAdmin) {
      accounts.administrator = await insertAdminAccount(conn, {
        full_name: administrator.full_name, email: administrator.email,
      }, admin);
    }
    return accounts;
  });
  await audit(admin, 'official.create', 'Sk_official', accounts.official.official_id, accounts.official.email);
  await audit(admin, 'youth.create_account', 'Youth_profile', youth.youth_id, accounts.youth.email);
  if (includeAdmin) await audit(admin, 'admin.create', 'Users', accounts.administrator.user_id, accounts.administrator.email);
  res.set('Cache-Control', 'no-store').status(201).json(accounts);
});

async function insertAdminAccount(conn, { full_name, email, phone_number, password }, createdBy, role = 'super_admin') {
  const em = String(email).trim().toLowerCase();
  if (!isAccountEmail(em)) throw new HttpError(400, 'Enter a valid account email.');
  const temp = password || generatePassword();
  const [r] = await conn.query(
    `INSERT INTO Users (full_name, email, phone_number, password, role, must_change_password, created_by)
     VALUES (?, ?, ?, ?, ?, TRUE, ?)`, [full_name.trim(), em, blankToNull(phone_number), await hash(temp), role, createdBy]);
  return { user_id: r.insertId, email: em, temp_password: temp };
}

const createSystemUser = role => asyncHandler(async (req, res) => {
  requireFields(req.body, ['full_name', 'email']);
  const account = await insertAdminAccount(pool, req.body, req.user.user_id, role);
  await audit(req.user.user_id, role + '.create', 'Users', account.user_id, account.email);
  res.set('Cache-Control', 'no-store').status(201).json(account);
});
const createAdmin = createSystemUser('super_admin');
const createCoordinator = createSystemUser('coordinator');
const createBarangay = createSystemUser('barangay');

const team = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.official_id, u.full_name, o.position, o.committee,
      (SELECT COUNT(*) FROM Program_project p WHERE p.lead_official_id=o.official_id AND p.status='ongoing') AS projects,
      (SELECT COUNT(*) FROM Event e WHERE e.created_by=u.user_id AND e.event_date>=CURRENT_DATE AND e.status IN ('planned','ongoing')) AS events
     FROM Sk_official o JOIN Users u ON u.user_id=o.user_id
     WHERE u.role='sk_official' AND u.is_active=TRUE AND o.status='active' ORDER BY u.full_name`);
  res.json(rows);
});

const assignCommittee = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const committee = typeof req.body.committee === 'string' ? req.body.committee.trim() : '';
  if (!Number.isSafeInteger(id) || !committee || committee.length > 100)
    throw new HttpError(400, 'Choose a member and enter a committee of up to 100 characters.');
  await withTx(async conn => {
    const [[member]] = await conn.query(
      `SELECT o.user_id FROM Sk_official o JOIN Users u ON u.user_id=o.user_id
       WHERE o.official_id=? AND o.status='active' AND u.role='sk_official' AND u.is_active=TRUE FOR UPDATE`, [id]);
    if (!member) throw new HttpError(404, 'Active SK member not found.');
    await conn.query('UPDATE Sk_official SET committee=? WHERE official_id=?', [committee,id]);
    await conn.query('INSERT INTO Notifications (user_id,title,message) VALUES (?,?,?)',
      [member.user_id,'Committee assignment', 'Your SK committee assignment was recorded for ' + committee + '.']);
  });
  await audit(req.user.user_id, 'committee.assign', 'Sk_official', id, committee);
  res.json({ committee });
});

const listUsers = asyncHandler(async (req, res) => {
  const pg = getPage(req);
  const role = req.query.role || 'sk_official';
  const where = role === 'all' ? ["u.role IN ('sk_official','super_admin','coordinator','barangay')"] : ['u.role = ?'];
  const params = role === 'all' ? [] : [role];
  where.push('u.email NOT LIKE ?');
  params.push(`%${DEMO_EMAIL_SUFFIX}`);
  if (req.query.search) { where.push('(u.full_name LIKE ? OR u.email LIKE ?)'); params.push(`%${req.query.search}%`, `%${req.query.search}%`); }
  if (req.query.active === '1' || req.query.active === '0') { where.push('u.is_active = ?'); params.push(Number(req.query.active)); }
  const from = `FROM Users u LEFT JOIN Sk_official o ON o.user_id = u.user_id WHERE ${where.join(' AND ')}`;
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from}`, params);
  const [rows] = await pool.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone_number, u.role, u.is_active, u.last_login_at, u.created_at,
            o.official_id, o.position, o.committee, o.purok_sitio, o.status AS official_status
     ${from} ORDER BY u.full_name LIMIT ? OFFSET ?`, [...params, pg.limit, pg.offset]);
  res.json(pageResult(rows, total, pg));
});

const updateUser = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[u]] = await pool.query('SELECT * FROM Users WHERE user_id = ?', [id]);
  if (!u || u.email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX)) throw new HttpError(404, 'User not found.');
  if (id === req.user.user_id && req.body.is_active === false) throw new HttpError(400, 'You cannot deactivate your own account.');
  const b = req.body;
  if (b.email !== undefined && !isAccountEmail(String(b.email).trim())) throw new HttpError(400, 'Enter a valid email.');
  await withTx(async (conn) => {
    await conn.query(
      'UPDATE Users SET full_name = ?, email = ?, phone_number = ?, is_active = ? WHERE user_id = ?',
      [b.full_name ? b.full_name.trim() : u.full_name, b.email ? b.email.trim().toLowerCase() : u.email,
       b.phone_number !== undefined ? blankToNull(b.phone_number) : u.phone_number,
       b.is_active !== undefined ? !!b.is_active : u.is_active, id]);
    if (u.role === 'sk_official' && (b.position !== undefined || b.committee !== undefined || b.purok_sitio !== undefined)) {
      await conn.query(
        'UPDATE Sk_official SET position = COALESCE(?, position), committee = ?, purok_sitio = ? WHERE user_id = ?',
        [b.position || null, blankToNull(b.committee), blankToNull(b.purok_sitio), id]);
    }
  });
  await audit(req.user.user_id, b.is_active === false ? 'user.deactivate' : 'user.update', 'Users', id, u.email);
  res.json({ message: 'Account updated.' });
});

const resetPassword = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[u]] = await pool.query('SELECT user_id, email FROM Users WHERE user_id = ?', [id]);
  if (!u || u.email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX)) throw new HttpError(404, 'User not found.');
  const temp = req.body.password || generatePassword();
  await pool.query('UPDATE Users SET password = ?, must_change_password = TRUE WHERE user_id = ?', [await hash(temp), id]);
  await audit(req.user.user_id, 'user.reset_password', 'Users', id, u.email);
  res.json({ email: u.email, temp_password: temp });
});

module.exports = { team, assignCommittee, createCoordinator, createBarangay, createOfficial, createMemberPair: createMemberAccounts(false), createRoleAccounts: createMemberAccounts(true), createAdmin, listUsers, updateUser, resetPassword, createOfficialAccount, insertAdminAccount };
