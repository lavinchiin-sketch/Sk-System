require('dotenv').config();
const isPostgres = /^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL || '');
const { pool, dbConfig } = isPostgres ? require('./postgres') : require('./mysql');

async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log(`[DB] Connected to ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
    conn.release();
  } catch (err) {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
  }
}

async function withTx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, withTx, dbConfig, testConnection, isPostgres };
