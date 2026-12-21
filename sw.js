const CACHE='nex-shell-v140';
const FILES=['./icons/news.svg?v=140','./relay.js?v=140','./pcm.js?v=140','./speech.js?v=140','./flow.css?v=140','./calls.js?v=140','./flow.js?v=140','./network.js?v=140','./vendor/supabase-js.js?v=140','./vendor/scan.js?v=140','./vendor/qr.js?v=140','./pulse.js?v=140','./pulse.css?v=140','./languages.js?v=140','./studio.css?v=140','./capture.js?v=140','./social.css?v=140','./legal.js?v=140','./','./index.html','./styles.css?v=140','./app.js?v=140','./stickers.js?v=140','./store.js?v=140','./news.js?v=140','./identity.js?v=140','./extras.js?v=140','./messenger.js?v=140','./manifest.webmanifest?v=140','./icons/icon.svg?v=140','./icons/icon-192.png?v=140','./icons/icon-512.png'];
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
self.addEventListener('message',e=>{
 if(e.data?.type==='preferences')e.waitUntil(caches.open('nex-device').then(cache=>cache.put('preferences',new Response(JSON.stringify({vibrate:!!e.data.vibrate,sound:!!e.data.sound})))));
});
self.addEventListener('push',e=>{
 let data={};try{data=e.data?.json()||{}}catch{}
 const title=typeof data.title==='string'?data.title:'NEX';
 const body=typeof data.body==='string'?data.body:'Новое сообщение';
 const target=/^(dm|room):[a-f0-9-]{36}$/i.test(data.target||'')?data.target:'';
 e.waitUntil((async()=>{
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 if(tabs.some(c=>c.url.startsWith(self.registration.scope)&&c.visibilityState==='visible'))return;
 const p=await caches.match('preferences').then(r=>r?.json()).catch(()=>null);
 const opts=p?.sound===false&&p?.vibrate===false?{silent:true}:{vibrate:p?.vibrate===false?[]:[70,50,90]};
 return self.registration.showNotification(title,{body,...opts,tag:typeof data.tag==='string'?data.tag:'nex-message',icon:'./icons/icon-192.png',badge:'./icons/icon-192.png',data:{target}})})());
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
