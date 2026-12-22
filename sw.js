const CACHE='nex-shell-v150';
const FILES=['./icons/news.svg?v=150','./relay.js?v=150','./pcm.js?v=150','./speech.js?v=150','./flow.css?v=150','./calls.js?v=150','./flow.js?v=150','./network.js?v=150','./vendor/supabase-js.js?v=150','./vendor/scan.js?v=150','./vendor/qr.js?v=150','./pulse.js?v=150','./pulse.css?v=150','./languages.js?v=150','./studio.css?v=150','./capture.js?v=150','./social.css?v=150','./legal.js?v=150','./','./index.html','./styles.css?v=150','./app.js?v=150','./stickers.js?v=150','./store.js?v=150','./news.js?v=150','./identity.js?v=150','./extras.js?v=150','./messenger.js?v=150','./manifest.webmanifest?v=150','./icons/icon.svg?v=150','./icons/icon-192.png?v=150','./icons/icon-512.png'];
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
