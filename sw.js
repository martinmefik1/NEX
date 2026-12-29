const CACHE='nex-shell-v161';
const FILES=['./chat.css?v=161','./location.js?v=161','./privacy.js?v=161','./personal.js?v=161','./history.js?v=161','./icons/news.svg?v=161','./relay.js?v=161','./pcm.js?v=161','./speech.js?v=161','./flow.css?v=161','./calls.js?v=161','./flow.js?v=161','./network.js?v=161','./vendor/supabase-js.js?v=161','./vendor/scan.js?v=161','./vendor/qr.js?v=161','./pulse.js?v=161','./pulse.css?v=161','./languages.js?v=161','./studio.css?v=161','./capture.js?v=161','./social.css?v=161','./legal.js?v=161','./','./index.html','./styles.css?v=161','./app.js?v=161','./stickers.js?v=161','./store.js?v=161','./news.js?v=161','./identity.js?v=161','./extras.js?v=161','./messenger.js?v=161','./manifest.webmanifest?v=161','./icons/icon.svg?v=161','./icons/icon-192.png?v=161','./icons/icon-512.png'];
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
 if(e.data?.type==='privacy')e.waitUntil(caches.open('nex-device').then(cache=>cache.put('pin-active',new Response(String(!!e.data.value)))));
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
 const lock=await caches.match('pin-active').then(r=>r?.text()).catch(()=>null)==='true';
 return self.registration.showNotification(lock?'NEX':title,{body:lock?'Новое сообщение':body,...opts,tag:typeof data.tag==='string'?data.tag:'nex-message',icon:'./icons/icon-192.png',badge:'./icons/icon-192.png',data:{target}})})());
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
