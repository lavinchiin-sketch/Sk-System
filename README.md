# Sangguniang Kabataan (SK) Management System

Isang PWA (gumagana sa web at puwedeng i-install sa phone) + Node.js/Express/MySQL backend.

Ang demo workspace ay naka-configure para sa **Barangay Lucero, Bolinao, Pangasinan**. Mga pangalan, events, amounts, at dokumentong nasa demo ay sample lang at hindi opisyal na tala ng barangay.

```
SK-System/
├── database/schema.sql     MySQL schema (17 tables, safe to re-run)
├── sk-backend/             API  (port 5000)
├── sk-pwa/                 Web app / PWA (port 5173)
├── DEPLOYMENT_GUIDE.md     VS Code -> GitHub -> Railway -> Vercel, step by step
└── README.md
```

## Features
| Module | Para kanino | Ano ang magagawa |
|---|---|---|
| Dashboard | Admin / SK Official | Youth count, pending requests, budget utilization, upcoming events, recent activity |
| Youth Profiling | Admin / SK Official | KK registry: add one, **bulk import**, filters (classification, purok), edit, give a youth a login |
| SK Officials | Admin | Create/edit officials and admins, reset passwords, activate/deactivate |
| Events & Activities | Admin / Official (manage), Youth (view) | Plan events, mark attendance (multi-select), status tracking |
| Budget Management | Admin / Official | Allocations, income/expense transactions with receipts, spending per allocation, link to events/projects |
| Programs & Projects | Admin / Official | CBYDP projects with lead official, budget vs. spent |
| Scholarships | Admin (programs), Official (review), Youth (apply) | Programs, applications with document upload, approve / reject / disbursed |
| Document Requests | Youth (request), Admin / Official (process) | Pending -> processing -> ready -> released (or rejected with reason) |
| Records & Files | Admin / SK Official | Upload, search, and organize SK resolutions, meeting minutes, CBYDP/ABYIP, budgets, and accomplishment reports |
| Reports & Analytics | Admin / Official | Demographics, events, projects, scholarships, documents, spending; printable |
| Settings | Admin | Barangay info, SK terms |
| Announcements | Admin / SK Official (publish), Youth (view) | Searchable Lucero community updates, with archive controls |
| Notifications | Everyone | In-app alerts for demo workspace, scholarship, and document activity |

### UX improvements
- Barangay Map route for Admin and Youth with a Lucero, Bolinao map search and an external directions link.
- The separate mobile-friendly web demo also includes announcements, event sign-ups, scholarship applications and admin review, notification inbox, global search, dark mode, and browser-local file uploads.
- Responsive navigation with role-based menu items, a mobile drawer, and clearer current-page state.
- Dashboard greeting with quick links, budget summary, youth breakdown, upcoming events, and latest activity.
- Updated sign-in page with demo account shortcuts and visible keyboard focus indicators.
- Subtle page and card motion, animated dialogs, and reduced-motion support for accessibility.

## Demo workspace
This ZIP also contains `SK-Portal-Demo/index.html`, a standalone, phone-friendly preview. Its new interactive demo actions are stored in the visitor's browser; they do not send changes to the API or official barangay records. Use the full PWA + backend below for server-backed workflows.

After creating the database and starting the API, run `npm run db:seed` from `sk-backend`. The demo seed is safe to re-run and adds 5 officials, 8 youth profiles, events and attendance, announcements, per-account notifications, finance entries, a scholarship application, a pending document request, and sample PDF attachments under `/uploads`. The Records & Files page includes sample resolution, KK assembly minutes, and CBYDP PDFs clearly marked as non-official demo files.

**Local demo accounts** (the seed command creates these defaults):

| Role | Email | Password |
|---|---|---|
| SK Administrator | `admin@demo.sk` | `DemoSK2026!` |
| Youth portal | `juan@demo.sk` | `YouthDemo2026!` |

The seed also creates official logins for Maria Santos, Rafael Cruz, Angela Reyes, Jose Lim, and Denise Cruz (`maria@demo.sk`, `rafael@demo.sk`, `angela@demo.sk`, `jose@demo.sk`, `denise@demo.sk`) using `DemoSK2026!`.

These are public demo credentials. Use them only with local/sample data; do not deploy them to a public or production system. You can set `DEMO_PASSWORD` and `DEMO_YOUTH_PASSWORD` in the backend `.env` before seeding to use different sample credentials. The login screen demo buttons use the defaults above.

## Roles
- **super_admin** – everything (SK Chairperson / system administrator)
- **sk_official** – day-to-day work: youth, events, budget entries, projects, reviews. Cannot manage accounts, allocations or settings.
- **youth** – self-service portal: see events, apply for scholarships, request documents.

There is **no public sign-up**. The first admin is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in the backend `.env` the first time the server starts. Every account created afterwards gets a one-time temporary password and must set its own on first login.

## Run it locally
```bash
# 1) Backend
cd sk-backend
npm install
cp .env.example .env        # fill in DB_PASSWORD, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:init             # creates database "sk_system" + 17 tables
npm run db:seed             # optional demo data
npm run dev                 # http://localhost:5000

# 2) PWA (new terminal)
cd sk-pwa
npm install
npm run dev                 # http://localhost:5173
```
For a blank system, log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set. For the seeded demo workspace, use one of the demo accounts above.

## Tip: how youth get a login
Youth Profiling -> click a youth -> **Create login** -> give them the email + temporary password shown once on screen.
