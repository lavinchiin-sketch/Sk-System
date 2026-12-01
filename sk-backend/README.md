# SK Management System — Backend

Node.js + Express + MySQL (mysql2). JWT auth, role-based access (super_admin / sk_official / youth), file uploads (multer), Socket.IO for live notifications.

## Setup
```bash
npm install
cp .env.example .env
npm run db:init      # create DB + tables (re-runnable)
npm run db:seed      # optional demo data
npm run dev
```
The optional seed creates a sample Barangay Lucero workspace for Bolinao, Pangasinan. Names, transactions, events, and PDF attachments are demonstration data only. `DEMO_PASSWORD` and `DEMO_YOUTH_PASSWORD` can override the seed's local demo passwords.
Scripts: `db:init`, `db:reset` (DROPS the database), `db:seed`, `start`, `dev`.

## Environment
| Variable | Notes |
|---|---|
| `DB_HOST/PORT/USER/PASSWORD/NAME` | Local MySQL. On Railway you can instead rely on `MYSQLHOST`, `MYSQLPORT`, ... or `MYSQL_URL` (auto-detected) |
| `DB_SSL=true` | For providers that require SSL |
| `JWT_SECRET` | 16+ random characters (server refuses to start otherwise) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | First super_admin, created automatically if none exists |
| `CORS_ORIGINS` | Comma-separated frontend URLs (no spaces). Empty = allow all (dev only) |
| `UPLOAD_DIR` | Use a persistent volume path in production (e.g. `/app/uploads`) |

Every list endpoint accepts `?page=&limit=` (or `?all=1`) and returns `{ data, total, page, limit, pages }`.
Health check: `GET /api/health`.
