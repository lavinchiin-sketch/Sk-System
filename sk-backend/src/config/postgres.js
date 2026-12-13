const { Pool, types } = require('pg');

const url = new URL(process.env.DATABASE_URL);
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
// Parse the URL fields explicitly so URL query parameters cannot disable TLS.
const dbConfig = {
  host: url.hostname.replace(/^\[|\]$/g, ''),
  port: Number(url.port || 5432),
  database: decodeURIComponent(url.pathname.slice(1)) || 'postgres',
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
};
const ca = process.env.DB_SSL_CA?.replace(/\\n/g, '\n');
const native = new Pool({
  ...dbConfig,
  ssl: isLocal && process.env.NODE_ENV !== 'production' ? false : { rejectUnauthorized: true, ca },
  max: 5,
  connectionTimeoutMillis: 10000,
  onConnect: async client => {
    await client.query("SET search_path TO sk_app");
    await client.query("SET TIME ZONE 'Asia/Manila'");
  },
});
native.on('error', err => console.error('[Postgres]', err.message));

// Preserve the numeric and date strings used by the existing API.
for (const oid of [1082, 1114]) types.setTypeParser(oid, value => value);
for (const oid of [20, 1700]) types.setTypeParser(oid, Number);

const primaryKeys = {
  users: 'user_id', sk_term: 'term_id', sk_official: 'official_id', youth_profile: 'youth_id',
  event: 'event_id', budget_category: 'category_id', budget_transaction: 'transaction_id',
  program_project: 'project_id', scholarship: 'scholarship_id', scholarship_application: 'application_id',
  record_delivery: 'delivery_id', document_request: 'request_id', sk_record: 'record_id', announcements: 'announcement_id',
};

async function query(client, sql, values = []) {
  let position = 0;
  let statement = sql.replace(/\?/g, () => '$' + ++position).replace(/\bLIKE\b/gi, 'ILIKE');
  const table = /^\s*INSERT INTO (\w+)/i.exec(sql)?.[1].toLowerCase();
  const key = primaryKeys[table];
  if (key) statement += ' RETURNING ' + key;
  try {
    const result = await client.query(statement, values);
    if (result.command === 'SELECT') return [result.rows];
    return [{ affectedRows: result.rowCount, insertId: key && result.rows[0]?.[key] }];
  } catch (err) {
    if (err.code === '23505') err.code = 'ER_DUP_ENTRY';
    if (err.code === '23503') err.code = 'ER_NO_REFERENCED_ROW_2';
    throw err;
  }
}

const pool = {
  query: (sql, values) => query(native, sql, values),
  end: () => native.end(),
  async getConnection() {
    const client = await native.connect();
    return {
      query: (sql, values) => query(client, sql, values),
      beginTransaction: () => client.query('BEGIN'),
      commit: () => client.query('COMMIT'),
      rollback: () => client.query('ROLLBACK'),
      release: () => client.release(),
    };
  },
};

async function initialize(sql) {
  const client = await native.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await native.end();
  }
}
module.exports = { pool, dbConfig, initialize };
