require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { dbConfig, isPostgres } = require('./db');

async function main() {
  const reset = process.argv.includes('--reset');
  if (isPostgres) {
    if (reset) throw new Error('db:reset is unavailable for PostgreSQL.');
    const sql = fs.readFileSync(path.join(__dirname, 'schema.postgres.sql'), 'utf8');
    await require('./postgres').initialize(sql);
    console.log('[DB Init] PostgreSQL schema sk_app is ready.');
    return;
  }
  const { database, ...serverCfg } = dbConfig;
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

  const admin = await mysql.createConnection({ ...serverCfg, multipleStatements: true });
  try {
    if (reset) {
      console.log(`[DB Init] Dropping database "${database}"...`);
      await admin.query(`DROP DATABASE IF EXISTS \`${database}\``);
    }
    try {
      await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    } catch (e) {
      console.log(`[DB Init] Could not create database (${e.code}); assuming "${database}" already exists.`);
    }
    await admin.query(`USE \`${database}\``);
    console.log('[DB Init] Running schema.sql...');
    await admin.query(sql);
    const [[recordColumn]] = await admin.query("SHOW COLUMNS FROM Sk_record LIKE 'record_type'");
    if (!recordColumn.Type.includes("'Disclosure Log'")) {
      await admin.query("ALTER TABLE Sk_record MODIFY record_type ENUM('Resolution','Meeting Minutes','CBYDP','ABYIP','Annual Budget','Accomplishment Report','Other','Meeting Notice','KK Assembly Minutes','Quarterly Financial Statement','Financial Report','Supplemental Budget','Disclosure Log') NOT NULL DEFAULT 'Other'");
    }
    const [[roleColumn]] = await admin.query("SHOW COLUMNS FROM Users LIKE 'role'");
    if (!roleColumn.Type.includes("'barangay'")) {
      await admin.query("ALTER TABLE Users MODIFY role ENUM('super_admin','sk_official','youth','coordinator','barangay') NOT NULL");
    }
    const [columns] = await admin.query('SHOW COLUMNS FROM Document_request');
    for (const [column, length] of [['pickup_at', 16], ['pickup_location', 160], ['fee_status', 16]]) {
      if (!columns.some(row => row.Field === column)) {
        await admin.query('ALTER TABLE Document_request ADD COLUMN ?? VARCHAR(' + length + ')', [column]);
      }
    }
    if (!columns.some(row => row.Field === 'barangay_received_at')) {
      await admin.query('ALTER TABLE Document_request ADD COLUMN barangay_received_at DATETIME');
    }
    if (!columns.some(row => row.Field === 'barangay_received_by')) {
      await admin.query('ALTER TABLE Document_request ADD COLUMN barangay_received_by INT');
    }
    await admin.query("UPDATE Document_request SET fee_status='free' WHERE document_type='Certificate of Indigency' AND status IN ('pending','processing','ready')");
    const [rows] = await admin.query('SHOW TABLES');
    console.log(`[DB Init] Done. ${rows.length} tables ready in "${database}".`);
  } catch (err) {
    console.error('[DB Init] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await admin.end();
  }
}
main().catch(err => { console.error(err.message); process.exitCode = 1; });
