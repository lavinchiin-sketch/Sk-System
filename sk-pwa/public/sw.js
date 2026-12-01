const CACHE = 'sk-system-v2';
const SHELL = ['/', '/index.html', '/manifest.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api') || u.pathname.startsWith('/uploads')) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request).then((c) => c || caches.match('/index.html'))));
});
