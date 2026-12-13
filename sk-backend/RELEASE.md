# SK System release and pilot

## Deploy one organization

- Give each organization its own backend, MySQL database and database user, uploads volume, and JWT secret. Set `NODE_ENV=production`, set `CORS_ORIGINS` to the exact frontend origin, and terminate HTTPS at the hosting provider. Never reuse the database or uploads between organizations.
- Run `npm ci` and `npm run db:init` in the backend. For an existing install, take a database and uploads backup first. The init command installs the new tables without a reset. Start the API and confirm `GET /api/health`.
- Build `sk-pwa` with `VITE_API_BASE_URL` set to that organization's HTTPS API. For a separate organization, configure the four optional branding/map variables in its frontend environment. The Lucero census panel is hidden in a separately branded build. Configure the organization's contact details in Settings using its first admin account.
- Keep encrypted database and uploads backups on independent storage. Restore both into a disposable environment and check accounts, events, requests, and private file downloads before launch.

## Lucero pilot

Use an approved test cohort from the SK office. Run one document request from Youth submission through SK review, ready-for-pickup, and release. Confirm that the Youth account sees the full recorded status history and that an unrelated Youth account cannot see the request. Run a capacity-one event with two youth accounts, cancel the confirmed spot, and confirm the other account is promoted and notified. Review the steps on a phone.

Record who tested, the date, the scenario, what happened, and what needs fixing. Verify the same scenarios in the intended hosted environment before opening access to residents. A public launch also needs a chosen account recovery process and administrator MFA.

## Coordinator and budget permissions

Apply the PostgreSQL migration `supabase/migrations/20261212000100_coordinator.sql` on existing installations before deploying the updated `sk-api` Edge Function. For existing MySQL installations, run the following once instead.

```sql
ALTER TABLE Users MODIFY role ENUM('super_admin','sk_official','youth','coordinator') NOT NULL;
```

Rebuild with `npm run build:edge` in sk-backend. From the repository root deploy using `supabase functions deploy sk-api` with the correct linked project and repository config. Verify the readiness endpoint. Publish both Pages entry points including the generated admin directory. The two logins use different storage keys but share an origin. The API enforces permissions.

Sign in at `/Sk-System/admin/` and open Accounts → Coordinators → Add coordinator. Deliver the generated temporary password privately. The coordinator signs in at `/Sk-System/#sign-in/coordinator`, changes the password, and assigns a committee to an active SK member. Verify the assignment in the member's notifications and the admin activity log. Budget transactions and allocations are managed by SK members. Admin reports retain aggregate figures.

## Pickup schedules

Before deploying the Edge Function apply `supabase/migrations/20261212000200_document_pickup.sql` after the coordinator migration. Local installations use `npm run db:init`. Existing requests retain their statuses. SK officials can add missing schedules with Reschedule. Times use Philippine local time and notifications are in-app. Open dashboards and requests refresh every 30 seconds while visible. Run `node --test test/pickup.test.js` from sk-backend.

## Document fees and barangay handover

After the coordinator and pickup migrations, apply `supabase/migrations/20261212000300_document_fees.sql` before deploying the rebuilt `sk-api`. For local installations use `npm run db:init`. Run `node --test test/*.test.js` and verify the deployed readiness endpoint. This migration keeps historical closed requests unchanged.

Online filing is free. Certificate of Indigency has a fixed zero fee. The barangay issues it and an active SK official confirms receipt before marking the request ready. For a previously ready certificate without a receipt record, confirm receipt before handover. A staff confirmation records the logged-in official and timestamp. It does not verify the document with a barangay system.

Use Admin Settings → Document fees to mark other named document types free only when confirmed for all applicants. This changes future requests. SK can also confirm a fee exemption for a specific request. Previously confirmed exemptions stay free. Other documents require individual review. The system accepts no payments.

## Barangay inbox and record delivery

Apply `supabase/migrations/20261213000100_record_delivery.sql` after the document fee migration and before deploying the new `sk-api`. Local installations can run `npm run db:init`. Confirm readiness and verify the role constraint, new record categories and mailbox actions with test accounts. Run `node --test test/*.test.js` from sk-backend.

In Admin → Accounts → Barangay, create an individual account for each designated receiving officer. Use a verified office address and provide temporary credentials privately. Keep the SK coordinator account for internal assignments. An existing coordinator does not automatically receive records.

1. In SK → Records & Files, upload an authorized copy. Check its content and title for private data before sending.
2. Choose Route record, select the recipient, verify the file and send. The barangay officer sees only copies sent to that account.
3. The recipient can acknowledge receipt or return the file for correction. The sender gets an in-app notification. Upload revised content as a separate record. Sent files stay linked to their history.
4. Use the external log for actions already carried out through the prescribed channel. Record the date, destination and reference. The portal does not transmit to outside agencies or certify physical posting, budget review, a signature or legal approval.
5. Confirm current retention, disclosure and designation rules with the responsible office. Remove access when a recipient leaves office.
