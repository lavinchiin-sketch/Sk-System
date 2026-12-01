# SK System release and pilot

## Deploy one organization

- Give each organization its own backend, MySQL database and database user, uploads volume, and JWT secret. Set `NODE_ENV=production`, set `CORS_ORIGINS` to the exact frontend origin, and terminate HTTPS at the hosting provider. Never reuse the database or uploads between organizations.
- Run `npm ci` and `npm run db:init` in the backend. For an existing install, take a database and uploads backup first. The init command installs the new tables without a reset. Start the API and confirm `GET /api/health`.
- Build `sk-pwa` with `VITE_API_BASE_URL` set to that organization's HTTPS API. For a separate organization, configure the four optional branding/map variables in its frontend environment. The Lucero census panel is hidden in a separately branded build. Configure the organization's contact details in Settings using its first admin account.
- Keep encrypted database and uploads backups on independent storage. Restore both into a disposable environment and check accounts, events, requests, and private file downloads before launch.

## Lucero pilot

Use an approved test cohort from the SK office. Run one document request from Youth submission through SK review, ready-for-pickup, and release. Confirm that the Youth account sees the full recorded status history and that an unrelated Youth account cannot see the request. Run a capacity-one event with two youth accounts, cancel the confirmed spot, and confirm the other account is promoted and notified. Review the steps on a phone.

Record who tested, the date, the scenario, what happened, and what needs fixing. Verify the same scenarios in the intended hosted environment before opening access to residents. A public launch also needs a chosen account recovery process and administrator MFA.
