# SK Management System — Backend

Node.js + Express + MySQL (mysql2). JWT auth, role-based access (super_admin / sk_official / youth), file uploads (multer), Socket.IO for live notifications.

## Setup
```bash
npm ci
cp .env.example .env
# Set the database credentials, JWT_SECRET, ADMIN_EMAIL, and ADMIN_PASSWORD in .env.
npm run db:init
npm run dev
```

For an existing database, run `npm run db:init` again before restarting the backend. It adds any missing event, waitlist, request-history, and SK file-sharing tables without resetting existing records. See [release and pilot steps](RELEASE.md) for deployment.

## Local accounts in Excel

After running `npm ci` and `npm run db:init` in this folder, run `npm run accounts:local` to create an Admin, SK Member, and Youth Member in local MySQL. Open `SK-Lucero-Accounts.xlsx` in this folder for their role-specific sign-in links, email usernames, and temporary passwords. All three change their temporary password on first sign-in. You can pass a different output path with `npm run accounts:local -- path/to/accounts.xlsx`.

## Member accounts

- **Excel for Admin, SK, and Youth accounts** — Sign in as the existing administrator and open **Member Accounts → Create Admin, SK, and Youth accounts**. Enter the new administrator and SK member details, then select an existing youth profile without a login. Create all three, then select **Download Excel** before closing the dialog.
- **SK members** — Sign in as the administrator and go to **Member Accounts → SK Members → Add SK member**. Enter the member’s name, email, and position.
- **Youth members** — As an administrator or SK member, open **Youth Profiling**. Add or open the youth member’s profile, then enter their email and select **Create youth account**.
- Share each member’s temporary password privately. Members use the same sign-in page, set a new password at first sign-in, and then see the workspace for their role.
- Administrators can reset passwords and activate or deactivate sign-in access from **Member Accounts**.

If you used the old sample seed, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for a real administrator before restarting. Startup retires the old `@demo.sk` logins and preserves their linked records and files. Use a fresh database for a workspace free of sample records.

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

## Supabase PostgreSQL

On the Node.js host, set the secret `DATABASE_URL` to the Supabase **Session pooler** PostgreSQL URI from **Connect** (port 5432). URL-encode the database password. For a server that supports IPv6, the direct PostgreSQL connection also works. The API uses a persistent session for its private schema and time zone. If the host needs the project CA, set `DB_SSL_CA` to the PEM certificate from Supabase. Remote connections verify TLS certificates.

Deploy from `sk-backend` with `npm ci`. Run `npm run db:init` before `npm start`. Initialization creates the SK tables in the private `sk_app` schema. Keep that schema outside Supabase's exposed Data API schemas. Existing local MySQL records require a separate data migration.

Set `NODE_ENV=production`, a random `JWT_SECRET`, the initial `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and `CORS_ORIGINS=https://lavinchiin-sketch.github.io`. Mount a persistent volume at `UPLOAD_DIR` for uploaded files. Once the HTTPS API is running, follow the GitHub Pages build instructions in the frontend README using its public API URL.

## Live Supabase Edge Function

The Supabase GitHub integration deploys the migrations and the `sk-api` function
from `main`. In `sk-backend`, run `npm ci` and `npm run build:edge` after
changing a controller, middleware, or PostgreSQL adapter. Commit the generated
function with its source. The function runs the same Express routes using
Supabase's server-side database connection. Uploaded files are kept in the
private database. The live database readiness endpoint is
`/functions/v1/sk-api/api/ready`.
