const CACHE='nex-shell-v180';
const FILES=['./workspace.js?v=180','./workspace.css?v=180','./extend.css?v=180','./studio.js?v=180','./apps.js?v=180','./effects.js?v=180','./meeting.js?v=180','./chat.css?v=180','./location.js?v=180','./privacy.js?v=180','./personal.js?v=180','./history.js?v=180','./icons/news.svg?v=180','./relay.js?v=180','./pcm.js?v=180','./speech.js?v=180','./flow.css?v=180','./calls.js?v=180','./flow.js?v=180','./network.js?v=180','./vendor/supabase-js.js?v=180','./vendor/scan.js?v=180','./vendor/qr.js?v=180','./pulse.js?v=180','./pulse.css?v=180','./languages.js?v=180','./studio.css?v=180','./capture.js?v=180','./social.css?v=180','./legal.js?v=180','./','./index.html','./styles.css?v=180','./app.js?v=180','./stickers.js?v=180','./store.js?v=180','./news.js?v=180','./identity.js?v=180','./extras.js?v=180','./messenger.js?v=180','./manifest.webmanifest?v=180','./icons/icon.svg?v=180','./icons/icon-192.png?v=180','./icons/icon-512.png'];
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
 const body=typeof data.body==='string'?data.body.replace(/\|\|[\s\S]*?(\|\||$)/g,'•••'):'Новое сообщение';
 const target=/^(dm|room):[a-f0-9-]{36}$/i.test(data.target||'')?data.target:'';
 e.waitUntil((async()=>{
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 if(tabs.some(c=>c.url.startsWith(self.registration.scope)&&c.visibilityState==='visible'))return;
 const p=await caches.match('preferences').then(r=>r?.json()).catch(()=>null);
 const opts=p?.sound===false&&p?.vibrate===false?{silent:true}:{vibrate:p?.vibrate===false?[]:[70,50,90]};
 const lock=await caches.match('pin-active').then(r=>r?.text()).catch(()=>null)==='true';
 return self.registration.showNotification(lock?'NEX':title,{body:lock?'Новое сообщение':body,...opts,tag:target?'nex-'+target:'nex-message',actions:target&&!lock?[{action:'reply',title:'Ответить'}]:[],icon:'./icons/icon-192.png',badge:'./icons/icon-192.png',data:{target}})})());
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const target=e.notification.data?.target||'';
 e.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=clients.find(c=>c.url.startsWith(self.registration.scope));
  if(existing){await existing.focus();existing.postMessage({type:'nex-open',target,reply:e.action==='reply'});return}
  await self.clients.openWindow(self.registration.scope+(target?'#notify='+encodeURIComponent(target):''));
 })());
});
