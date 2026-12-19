const CACHE='nex-shell-v5';
const FILES=['./','./index.html','./styles.css?v=5','./app.js?v=5','./store.js?v=5','./news.js?v=5','./identity.js?v=5','./messenger.js?v=5','./manifest.webmanifest?v=5','./icons/icon.svg?v=5','./icons/icon-192.png?v=5','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nex-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
