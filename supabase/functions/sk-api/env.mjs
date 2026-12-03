import { createHmac } from 'node:crypto';

function configuration() {
  const database = Deno.env.get('SK_DATABASE_URL') || Deno.env.get('SUPABASE_DB_URL');
  if (!database) throw new Error('missing database');
  const url = new URL(database);
  if (url.hostname.endsWith('.pooler.supabase.com') && url.port === '6543') url.port = '5432';
  const signingSecret = Deno.env.get('SK_JWT_SECRET') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || database;
  const JWT_SECRET = createHmac('sha256', signingSecret).update('sk-lucero/app-session/v1').digest('hex');
  return {
    DATABASE_URL: url.toString(), JWT_SECRET, NODE_ENV: 'production',
    DB_SSL_CA: Deno.env.get('DB_SSL_CA'), SK_FILE_STORE: 'postgres',
    UPLOAD_DIR: '/tmp/uploads', CORS_ORIGINS: 'https://lavinchiin-sketch.github.io',
  };
}

export const edgeEnv = configuration();
