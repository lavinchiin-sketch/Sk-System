const scope=new URL(self.registration.scope);
const prefix='sk-system:'+scope.pathname+':';
const assets=["pages-assets/BarlowCondensed-Bold-CQj3XIHL.ttf","pages-assets/index-CCrPthLg.js","pages-assets/index-DI7cIN7r.js","pages-assets/index-_SNolyyj.js","pages-assets/lucero-island-BEWCf89x.webp","pages-assets/main-D34gCqx-.css","pages-assets/main-D3st6nRk.js"];
const version="d0ffc70b76a6";
const cacheName=prefix+version;
const shell=new URL('index.html',scope).href;
const urls=new Set([...assets,'index.html','manifest.json','icon-192.png','icon-512.png'].map(name=>new URL(name,scope).href));

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==scope.origin) return;
  if(req.mode==='navigate' && [scope.pathname,new URL(shell).pathname].includes(url.pathname)){
    event.respondWith(fetch(req,{cache:'no-cache'}).catch(async()=> (await (await caches.open(cacheName)).match(shell)) || Response.error()));
  } else if(urls.has(url.href) && url.href!==shell){
    event.respondWith((async()=> (await (await caches.open(cacheName)).match(req)) || fetch(req))());
  }
});
