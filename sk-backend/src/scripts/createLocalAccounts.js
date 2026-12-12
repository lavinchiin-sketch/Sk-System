require('dotenv').config();
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { pool, dbConfig, withTx } = require('../config/db');
const { createOfficialAccount, insertAdminAccount } = require('../controllers/usersController');
const { createYouthAccount } = require('../controllers/youthController');

async function main() {
  if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '::1', '[::1]'].includes(dbConfig.host)) {
    throw new Error('Use this command with a local MySQL database outside production.');
  }

  const output = path.resolve(process.argv[2] || 'SK-Lucero-Accounts.xlsx');
  if (path.extname(output).toLowerCase() !== '.xlsx') throw new Error('The output filename must end in .xlsx.');
  const { default: writeXlsxFile } = await import('write-excel-file/node');
  const batch = randomBytes(5).toString('hex');
  const adminName = 'Lucero Admin';
  const officialName = 'Lucero SK Member';
  const youthName = 'Lucero Youth Member';
  const email = (role) => `${role}.${batch}@lucero.test`;
  let file;

  try {
    await withTx(async (conn) => {
      const admin = await insertAdminAccount(conn, { full_name: adminName, email: email('admin') }, null);
      const official = await createOfficialAccount(conn, {
        full_name: officialName, email: email('sk'), position: 'SK Member',
      }, admin.user_id);
      const [profile] = await conn.query('INSERT INTO Youth_profile (full_name, created_by) VALUES (?, ?)', [youthName, admin.user_id]);
      const youth = await createYouthAccount(conn, profile.insertId, { email: email('youth') }, admin.user_id);
      const portalUrl = (key) => key === 'admin' ? 'http://localhost:5173/admin/' : `http://localhost:5173/#sign-in/${key}`;
      const rows = [
        ['Admin', adminName, admin.email, admin.temp_password, portalUrl('admin')],
        ['SK Member', officialName, official.email, official.temp_password, portalUrl('sk')],
        ['Youth Member', youthName, youth.email, youth.temp_password, portalUrl('youth')],
      ];
      const header = ['Role', 'Name', 'Username (email)', 'Temporary password', 'Sign-in link']
        .map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#DFF4EC' }));
      const columns = [18, 28, 40, 26, 65].map((width) => ({ width }));
      const workbook = await writeXlsxFile([
        { sheet: 'Read Me', columns: [{ width: 90 }], data: [
          ['SK Lucero local accounts'],
          ['Start the backend and frontend, then use the sign-in link on your role’s tab.'],
          ['Set a new password on your first sign-in. Share only the intended account details privately.'],
        ] },
        { sheet: 'All Accounts', data: [header, ...rows], columns },
        ...rows.map((row) => ({ sheet: row[0], data: [header, row], columns })),
      ]).toBuffer();
      file = await fs.open(output, 'wx', 0o600);
      await file.writeFile(workbook);
      await file.close();
    });
  } catch (err) {
    if (file) {
      await file.close().catch(() => {});
      await fs.unlink(output).catch(() => {});
    }
    if (err.code === 'EEXIST') throw new Error('The Excel file already exists. Choose a different output filename.');
    throw err;
  }

  console.log(`Three local accounts created. Excel file: ${output}`);
  console.log('Each account must change its temporary password on first sign-in.');
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
}).finally(() => pool.end());
