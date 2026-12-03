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

Rebuild the public version from `sk-pwa` with the following command, then
replace those published files with the corresponding files from `dist/`.

```bash
VITE_PUBLIC_ONLY=true npm run build -- --base=/Sk-System/ --assetsDir=pages-assets
```

For hosted sign-in, build with `VITE_PUBLIC_ONLY=false` and
`VITE_API_BASE_URL` set to the hosted HTTPS backend's `/api` URL. The backend
must allow the GitHub Pages origin in `CORS_ORIGINS` and use its hosted MySQL
database. Set these values in the build environment. Keep backend secrets in
the backend environment.
