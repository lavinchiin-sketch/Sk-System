# SK Management System — PWA

React + Vite + Tailwind. One responsive app for all roles: sidebar on desktop, slide-in menu on phones; installable ("Add to Home Screen").

```bash
npm install
cp .env.example .env     # VITE_API_BASE_URL=http://localhost:5000/api
npm run dev              # http://localhost:5173
npm run build
```
`VITE_API_BASE_URL` is baked in at **build time**: on Vercel, set it in Environment Variables and then **redeploy** (without build cache) for it to take effect.

## GitHub Pages

The repository's Pages source is the root of `main`. The root HTML, manifest,
service worker, icons, and `pages-assets/` are the published frontend build.

The production build points at the Supabase Edge Function in `.env.production`.
From `sk-pwa`, rebuild the Pages files with:

```bash
npm run build -- --base=/Sk-System/ --assetsDir=pages-assets
```

Copy the generated assets and root files from `dist/` into the repository root
and push to `main`. Local development uses the local API by default.
