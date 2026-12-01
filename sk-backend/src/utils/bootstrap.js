const { pool } = require('../config/db');
const { hash } = require('./password');
const { isAccountEmail, DEMO_EMAIL_SUFFIX } = require('./http');

async function ensureAdmin() {
  // Retire accounts from the old seed while preserving linked records and audit history.
  const demoEmails = `%${DEMO_EMAIL_SUFFIX}`;
  await pool.query(
    "UPDATE Users SET is_active = FALSE, password = '' WHERE email LIKE ? AND (is_active OR password <> '')",
    [demoEmails]
  );

  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  const [[{ n }]] = await pool.query(
    "SELECT COUNT(*) AS n FROM Users WHERE role = 'super_admin' AND email NOT LIKE ?",
    [demoEmails]
  );
  if (n > 0) return;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn('[Bootstrap] No super_admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD.');
    return;
  }
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (!isAccountEmail(email)) throw new Error('Set ADMIN_EMAIL to a valid administrator email.');
  await pool.query(
    "INSERT INTO Users (full_name, email, password, role, must_change_password) VALUES (?, ?, ?, 'super_admin', FALSE)",
    [ADMIN_NAME || 'SK Administrator', email, await hash(ADMIN_PASSWORD)]
  );
  console.log(`[Bootstrap] First super_admin created: ${ADMIN_EMAIL}`);
}
module.exports = { ensureAdmin };
