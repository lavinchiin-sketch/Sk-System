# SK Management System — PWA

React + Vite + Tailwind. One responsive app for all roles: sidebar on desktop, slide-in menu on phones; installable ("Add to Home Screen").

```bash
npm install
cp .env.example .env     # VITE_API_BASE_URL=http://localhost:5000/api
npm run dev              # http://localhost:5173
npm run build
```
`VITE_API_BASE_URL` is baked in at **build time**: on Vercel, set it in Environment Variables and then **redeploy** (without build cache) for it to take effect.
