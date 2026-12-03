// Supabase routes /functions/v1/sk-api/* to this Express application.
import express from 'npm:express@4.22.3';
import process from 'node:process';
import { createHmac } from 'node:crypto';

const database = Deno.env.get('SK_DATABASE_URL') || Deno.env.get('SUPABASE_DB_URL');
if (!database) throw new Error('Missing backend database connection');
const url = new URL(database);
// The application uses a schema search path, so use Supavisor session mode.
if (url.hostname.endsWith('.pooler.supabase.com') && url.port === '6543') url.port = '5432';
process.env.DATABASE_URL = url.toString();
process.env.NODE_ENV = 'production';
process.env.SK_FILE_STORE = 'postgres';
process.env.CORS_ORIGINS = 'https://lavinchiin-sketch.github.io';
const signingSecret = Deno.env.get('SK_JWT_SECRET') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
if (!signingSecret) throw new Error('Missing server signing secret');
process.env.JWT_SECRET = createHmac('sha256', signingSecret).update('sk-lucero/app-session/v1').digest('hex');

const { default: api } = await import('./app.mjs');
const server = express();
server.use('/sk-api', api);
server.listen(8000);
