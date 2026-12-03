require('dotenv').config();
const mysql = require('mysql2/promise');

function resolveConfig() {
  const env = process.env;
  let cfg;
  const url = env.DATABASE_URL || env.MYSQL_URL;
  if (env.DB_HOST) {
    cfg = {
      host: env.DB_HOST,
      port: Number(env.DB_PORT || 3306),
      user: env.DB_USER || 'root',
      password: env.DB_PASSWORD || '',
      database: env.DB_NAME || 'sk_system',
    };
  } else if (url && url.startsWith('mysql')) {
    const u = new URL(url);
    cfg = {
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.replace('/', '') || 'railway',
    };
  } else {
    cfg = {
      host: env.MYSQLHOST || 'localhost',
      port: Number(env.MYSQLPORT || 3306),
      user: env.MYSQLUSER || 'root',
      password: env.MYSQLPASSWORD || env.DB_PASSWORD || '',
      database: env.MYSQLDATABASE || env.DB_NAME || 'sk_system',
    };
  }
  if (env.DB_SSL === 'true') cfg.ssl = { rejectUnauthorized: false };
  return cfg;
}

const dbConfig = resolveConfig();
const TZ = process.env.DB_TIMEZONE || '+08:00';

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  decimalNumbers: true,
});

pool.on('connection', (conn) => {
  conn.query(`SET time_zone = '${TZ}'`);
});

module.exports = { pool, dbConfig };
