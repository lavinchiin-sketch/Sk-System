# SK System — Gabay sa Pag-setup at Pag-deploy (hakbang-hakbang)

Sundan nang sunod-sunod. Nilagay ko na rito ang mga problemang nakaharap natin sa OJT deployment para hindi na maulit.

---

## 0. I-install muna (isang beses lang)
Node.js (LTS), MySQL Community Server, Git, VS Code. Mag-sign up sa github.com, railway.app, vercel.com (gamit ang GitHub login).

Check sa terminal: `node -v`, `git --version`, `mysql --version`.
Kung "mysql is not recognized": idagdag ang `C:\Program Files\MySQL\MySQL Server 8.0\bin` sa **Path** (Windows → Environment Variables) at i-restart ang terminal.

> ⚠️ **Ilagay ang project sa labas ng OneDrive** (hal. `C:\Projects\SK-System`). Ang OneDrive ay nagdudulot ng `ECONNRESET` at lock errors sa `npm install`.

---

## 1. Subukan muna sa sarili mong computer

### 1.1 Backend
1. VS Code → **File → Open Folder** → `SK-System\sk-backend`.
2. Terminal (`` Ctrl+` ``): `npm install`
3. Kopyahin ang `.env.example` → pangalanan na `.env`. Punan:
   ```
   DB_PASSWORD=<password ng MySQL mo>
   JWT_SECRET=kahit-anong-mahabang-random-text-123456
   ADMIN_EMAIL=admin@sk.gov.ph
   ADMIN_PASSWORD=<malakas na password>
   ```
   (walang space sa paligid ng `=`, walang quotes)
4. `npm run db:init` → dapat: `17 tables ready in "sk_system"`
5. (opsyonal) `npm run db:seed` para may sample data
6. `npm run dev` → dapat: `API running on port 5000`
7. Chrome: `http://localhost:5000/api/health` → `{"status":"ok"...}`

### 1.2 PWA
Bagong VS Code window → `SK-System\sk-pwa` → `npm install` → `npm run dev` → buksan `http://localhost:5173` → mag-login gamit ang `ADMIN_EMAIL`/`ADMIN_PASSWORD`.

Subukan: Youth Profiling → Bulk import → Create login para sa isang youth → mag-login bilang youth sa ibang browser (Incognito) → mag-request ng document → balik sa admin at i-process.

---

## 2. GitHub — 2 repository lang
Kailangan ng **2 repo**: `sk-backend` at `sk-pwa`.

Para sa bawat folder (sa loob ng folder, sa terminal):
```bash
git init
git add .
git commit -m "Initial commit"
```
Sa github.com: **+ → New repository** → pangalan (`sk-backend`) → **huwag** i-check ang README/.gitignore/license → **Create**.
Kopyahin ang URL na ipinapakita ng GitHub, tapos:
```bash
git remote add origin https://github.com/<username>/sk-backend.git
git branch -M main
git push -u origin main
```
Ulitin para sa `sk-pwa`. (`.gitignore` na ang bahala sa `node_modules` at `.env` — hindi sila maa-upload.)

Kung `fatal: 'origin' does not appear to be a git repository` → hindi pa na-add ang origin; ulitin ang `git remote add origin ...` (o `git remote set-url origin ...` kung meron na pero mali).

---

## 3. Railway — Database + Backend

### 3.1 Database
1. railway.app → **New Project → Provision MySQL**.
2. Buksan ang **MySQL** service → **Variables** → hanapin ang `MYSQL_PUBLIC_URL`, parang:
   `mysql://root:PASSWORD@HOST.proxy.rlwy.net:PORT/railway`
   Hatiin: user=`root`, password, host (`...proxy.rlwy.net`), port, database=`railway`.
3. **I-import ang schema** (sa sarili mong computer, nasa loob ng `SK-System` folder):
   ```bash
   mysql -h <host> -P <port> -u root -p railway < database/schema.sql
   ```
   Ilagay ang password. Walang lalabas = tagumpay. I-verify: `mysql -h <host> -P <port> -u root -p railway` → `SHOW TABLES;` → 17 tables.
   > Gamitin ang **public** host (`proxy.rlwy.net`), hindi ang `mysql.railway.internal` — iyon ay gumagana lang sa loob ng Railway.
   > **Kung wala pang tables, mag-ka-crash ang backend** na may `Table 'railway.Users' doesn't exist`. Ito ang dahilan; i-import muna ang schema.

### 3.2 Backend service
1. Sa parehong project: **+ New → GitHub Repo → sk-backend**.
2. Backend service → **Variables → Raw Editor** → i-paste (palitan ang mga halaga):
   ```
   JWT_SECRET=gumawa-ng-mahabang-random-na-text-dito-123456
   ADMIN_EMAIL=admin@sk.gov.ph
   ADMIN_PASSWORD=<malakas na password>
   ADMIN_NAME=SK Administrator
   UPLOAD_DIR=/app/uploads
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   DB_NAME=${{MySQL.MYSQLDATABASE}}
   ```
   Kung hindi "MySQL" ang eksaktong pangalan ng database service mo sa canvas, palitan ang salitang `MySQL` sa itaas. Save → mag-re-redeploy.
3. **Settings → Networking → Generate Domain** → kopyahin ang URL, hal. `sk-backend-production.up.railway.app`.
4. **Settings → Volumes → New Volume** → mount path `/app/uploads` (para hindi mawala ang mga na-upload na file).
5. Test sa browser: `https://<iyong-domain>/api/health` → `{"status":"ok"...}`.

Sa **Deployments → Deploy Logs** dapat makita:
```
[DB] Connected ...
[Bootstrap] First super_admin created: admin@sk.gov.ph
[Server] SK Management System API running on port ...
```

> ⚠️ Railway ay may bayad na ngayon (kailangan ng card; ~$5/buwan pagkatapos ng trial).

---

## 4. Vercel — ang PWA
1. vercel.com → **Add New → Project** → import ang `sk-pwa` repo. Framework: **Vite**.
2. **Environment Variables**:
   ```
   VITE_API_BASE_URL = https://<iyong-railway-domain>/api
   ```
   Dapat may `https://`, may `/api` sa dulo, **walang** trailing slash, walang `:PORT`.
3. **Deploy**. Makukuha mo ang link (Project → **Domains**), hal. `https://sk-pwa.vercel.app`.

> ⚠️ Naka-"bake" sa build ang `VITE_API_BASE_URL`. Kung nadagdag/binago mo ito **pagkatapos** ng unang deploy: **Deployments → ⋮ → Redeploy** (i-uncheck ang "Use existing Build Cache"). Kapag nakita mong tumatawag ang app sa `localhost:5000` (`ERR_CONNECTION_REFUSED`), ito ang dahilan.

---

## 5. Ikonekta (CORS) at subukan
Railway → backend → Variables → idagdag:
```
CORS_ORIGINS=https://sk-pwa.vercel.app
```
(kung may custom domain o higit sa isang URL, paghiwalayin ng kuwit, walang space). Save → mag-re-redeploy.

Pagsubok:
1. Buksan ang Vercel link → mag-login gamit ang `ADMIN_EMAIL`/`ADMIN_PASSWORD` mula sa Railway.
2. Settings → magdagdag ng SK Term → Officials → gumawa ng SK Official.
3. Youth Profiling → Bulk import → Create login para sa isang youth.
4. Sa phone: buksan ang link → **Add to Home Screen** (Chrome: ⋮ → Install app).

---

## Troubleshooting
| Problema | Dahilan / Ayos |
|---|---|
| `Table 'railway.Users' doesn't exist` (crash) | Hindi pa na-import ang `schema.sql` sa Railway MySQL (Hakbang 3.1) |
| `Cannot reach the server` / `ERR_CONNECTION_REFUSED localhost:5000` | Mali o walang `VITE_API_BASE_URL`, o hindi pa na-redeploy sa Vercel |
| `Not allowed by CORS` | Mali/may space ang `CORS_ORIGINS`, o kulang ang URL |
| `Access denied` habang nag-i-import ng schema | Mali ang host/password; gamitin ang **public** details |
| `ECONNRESET` sa `npm install` | Nasa OneDrive ang folder; ilipat sa `C:\Projects`; `npm cache clean --force` |
| Nawala ang mga na-upload na file | Walang Volume sa `/app/uploads` |
| `git push` humihingi ng password | Gumamit ng Personal Access Token, o VS Code Source Control panel |
| Hindi makapag-login pagkatapos ng deploy | Tingnan ang Deploy Logs; siguraduhing tama ang `ADMIN_EMAIL`/`ADMIN_PASSWORD` at may `[Bootstrap]` line |

Kapag may binago ka sa code: i-`git push` sa GitHub — awtomatikong magre-redeploy ang Railway at Vercel.
