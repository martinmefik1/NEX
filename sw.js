const CACHE='nex-shell-v91';
const FILES=['./','./index.html','./styles.css?v=91','./app.js?v=91','./stickers.js?v=91','./store.js?v=91','./news.js?v=91','./identity.js?v=91','./extras.js?v=91','./messenger.js?v=91','./manifest.webmanifest?v=91','./icons/icon.svg?v=91','./icons/icon-192.png?v=91','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nex-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
self.addEventListener('push',e=>{
 let data={};try{data=e.data?.json()||{}}catch{}
 const title=typeof data.title==='string'?data.title:'NEX';
 const body=typeof data.body==='string'?data.body:'Новое сообщение';
 const target=/^(dm|room):[a-f0-9-]{36}$/i.test(data.target||'')?data.target:'';
 e.waitUntil(self.registration.showNotification(title,{body,tag:typeof data.tag==='string'?data.tag:'nex-message',icon:'./icons/icon-192.png',badge:'./icons/icon-192.png',data:{target}}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const target=e.notification.data?.target||'';
 e.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=clients.find(c=>c.url.startsWith(self.registration.scope));
  if(existing){await existing.focus();existing.postMessage({type:'nex-open',target});return}
  await self.clients.openWindow(self.registration.scope+(target?'#notify='+encodeURIComponent(target):''));
 })());
});
