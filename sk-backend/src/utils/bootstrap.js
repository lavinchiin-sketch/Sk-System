const { pool } = require('../config/db');
const { hash } = require('./password');
async function ensureAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM Users WHERE role = 'super_admin'");
  if (n > 0) return;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn('[Bootstrap] No super_admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD.');
    return;
  }
  await pool.query(
    "INSERT INTO Users (full_name, email, password, role, must_change_password) VALUES (?, ?, ?, 'super_admin', FALSE)",
    [ADMIN_NAME || 'SK Administrator', ADMIN_EMAIL.toLowerCase(), await hash(ADMIN_PASSWORD)]
  );
  console.log(`[Bootstrap] First super_admin created: ${ADMIN_EMAIL}`);
}
module.exports = { ensureAdmin };
