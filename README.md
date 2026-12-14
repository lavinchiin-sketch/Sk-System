# SK Lucero

[Public website](https://lavinchiin-sketch.github.io/Sk-System/) · [Admin sign-in](https://lavinchiin-sketch.github.io/Sk-System/?portal=admin)

## Local presentation in VS Code

Open the project folder containing **Start-SK.cmd**, **local-demo**, **sk-pwa** and **sk-backend**. Use Node.js 18 or later. With Node installed, the demo needs no downloads, database setup or API keys.

In **Terminal → New Terminal** run this from the project root.

```sh
node local-demo/server.cjs
```

Open **http://127.0.0.1:4173/** or the address printed in the terminal if that port was busy. Keep the terminal open and press Ctrl+C when done.

You can also use **Terminal → Run Task → SK Lucero - Start localhost demo**, run `npm start`, or double-click **Start-SK.cmd** on Windows. These try to open your browser automatically on Windows.

Select **Offline demo · Roles** to switch between Youth, SK Official, Coordinator, Barangay and System Admin. Stay in one tab to show changes across accounts. Refreshing or closing the tab resets the sample database. Use sample information only.

The local server serves a prebuilt classroom version from `local-demo/SK-Offline.html.gz`. It runs a temporary PostgreSQL database via PGlite in your browser. Its role switcher is only for demonstrations. It does not connect to Supabase. The snapshot includes its own copies of the UI and sample workflows. Source edits require the development setup below to appear.

## Developing the application

For a fresh install, connect to the internet, stop older dev servers and run these commands from the repository root. Each subproject has its own package lock. On Windows PowerShell you can use `npm.cmd` in place of `npm`.

```sh
npm --prefix sk-pwa ci --include=dev
npm run dev:frontend
```

The frontend normally opens on http://localhost:5173. If Vite reports “Are they installed?”, read the missing module names immediately above that line. Run the clean install in the frontend project and check its output for errors before starting Vite again.

For sign-in with your own database, follow [backend setup](sk-backend/README.md) to configure MySQL, create a private `sk-backend/.env`, install the backend dependencies and initialize the database. Start the configured API in a second terminal with `npm run dev:backend`. The frontend defaults to http://localhost:5000/api. Check http://localhost:5000/api/ready before testing account sign-in. Production uses [Supabase migrations and the sk-api function](sk-backend/RELEASE.md).

The demo accounts only work in the presentation. A fresh database needs its own accounts.
