const CACHE='nex-shell-v110';
const FILES=['./languages.js?v=110','./studio.css?v=110','./capture.js?v=110','./social.css?v=110','./legal.js?v=110','./','./index.html','./styles.css?v=110','./app.js?v=110','./stickers.js?v=110','./store.js?v=110','./news.js?v=110','./identity.js?v=110','./extras.js?v=110','./messenger.js?v=110','./manifest.webmanifest?v=110','./icons/icon.svg?v=110','./icons/icon-192.png?v=110','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nex-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const versioned=new Set(FILES.filter(path=>path.includes('?v=')).map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(versioned.has(e.request.url)){
  e.respondWith(caches.match(e.request,{cacheName:CACHE}).then(cached=>cached||fetch(e.request),()=>fetch(e.request)));
  return;
 }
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
