// Adapt the existing Express routes to Supabase's fetch-based runtime.
import handleExpress from 'npm:serverless-http@3.2.0';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { createHmac } from 'node:crypto';

let stage = 'configuration';
async function initialize() {
  const database = Deno.env.get('SK_DATABASE_URL') || Deno.env.get('SUPABASE_DB_URL');
  if (!database) throw new Error('missing database');
  const url = new URL(database);
  if (url.hostname.endsWith('.pooler.supabase.com') && url.port === '6543') url.port = '5432';
  stage = 'runtime settings';
  process.env.DATABASE_URL = url.toString();
  process.env.NODE_ENV = 'production';
  process.env.SK_FILE_STORE = 'postgres';
  process.env.CORS_ORIGINS = 'https://lavinchiin-sketch.github.io';
  const signingSecret = Deno.env.get('SK_JWT_SECRET') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || database;
  process.env.JWT_SECRET = createHmac('sha256', signingSecret).update('sk-lucero/app-session/v1').digest('hex');
  stage = 'load routes';
  const { default: api } = await import('./app.mjs');
  stage = 'request adapter';
  return handleExpress(api, { binary: true });
}

let application: ReturnType<typeof initialize>;
Deno.serve(async request => {
  try {
    application ??= initialize();
    const handler = await application;
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/sk-api(?=\/|$)/, '');
    const result = await handler({
      version: '2.0', rawPath: path, rawQueryString: url.search.slice(1),
      headers: Object.fromEntries(request.headers),
      requestContext: { http: { method: request.method, path, sourceIp: request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || '127.0.0.1' } },
      body: request.body ? Buffer.from(await request.arrayBuffer()).toString('base64') : undefined,
      isBase64Encoded: true,
    }, {});
    return new Response(result.body && ![204,304].includes(result.statusCode)
      ? Buffer.from(result.body, result.isBase64Encoded ? 'base64' : 'utf8') : null,
      { status: result.statusCode, headers: result.headers });
  } catch (err) {
    console.error('SK API initialization or request failed', err.name, err.message);
    return Response.json({ message: 'The SK service is temporarily unavailable.', errorType: err.name,
      stage, operation: (String(err.message).match(/[A-Za-z0-9_.]+(?= is not supported| is not implemented)/i) || [])[0] }, { status: 503 });
  }
});
