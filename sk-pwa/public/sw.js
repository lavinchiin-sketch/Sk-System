const scope = new URL(self.registration.scope);
const cachePrefix = `sk-system:${scope.pathname}:`;
const cacheName = `${cachePrefix}v4`;
const shell = ['.', 'index.html', 'manifest.json'].map((path) => new URL(path, scope).href);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode !== 'navigate' || !url.href.startsWith(scope.href)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (/^(api|uploads)(\/|$)/.test(path)) return;
  event.respondWith(fetch(event.request, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok && (path === '' || path === 'index.html')) {
      const cache = await caches.open(cacheName);
      await cache.put(new URL('index.html', scope), response.clone());
    }
    return response;
  }).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(new URL('index.html', scope)) || Response.error();
  }));
});
