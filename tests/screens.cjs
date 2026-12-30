const {chromium,webkit,devices}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
const qrBundle=require('esbuild').buildSync({entryPoints:[require.resolve('qrcode/lib/browser.js')],bundle:true,format:'esm',write:false}).outputFiles[0].text;
require('./foreground.cjs');
const longThread=require('./history.cjs');
const fixture=`
const me={id:'me',display_name:'Никита',username:'nikita',profile_color:'violet'};
const partner={id:'p1',display_name:'Алиса',username:'alice',profile_color:'rose',status_text:'На связи',bio:'Снимаю город и собираю плейлисты для прогулок.'};
const postTime=new Date().toISOString();
const threadData=[
 {id:'m1',sender_id:'p1',body:'Привет! Идём гулять в парк?',created_at:postTime},
 {id:'m2',sender_id:'me',body:stickerLabel(0,0),created_at:postTime},
 {id:'m3',sender_id:'me',body:'Давай! Встречаемся у входа?',created_at:postTime},
 {id:'m4',sender_id:'p1',body:'Голосовое сообщение',media:'voice',created_at:postTime},
 {id:'m5',sender_id:'p1',body:'Я уже выхожу 😊',created_at:postTime}
];
const postsQA=[{id:'s',author:'p1',story:true,body:'Вечерняя прогулка ✨',created_at:postTime},{id:'s2',author:'p1',story:true,body:'Музыка дня 🎧',created_at:postTime},{id:'s3',author:'p1',story:true,body:'Планы на выходные',created_at:postTime},{id:'p',author:'p1',story:false,body:'Сегодня в парке особенно красиво. Кто со мной на прогулку?',created_at:postTime}];
sb={rpc:(name)=>name==='nex_code_state'?{maybeSingle:async()=>({data:{issued:3,remaining:2}})}:Promise.resolve({data:name==='nex_online'?[{person:'p1'}]:name==='nex_visit'?[{online:true}]:true}),from:(name)=>{
 let pins=false;
 const q={range(){return q},gt(){return q},ilike(){return q},select(){return q},eq(){return q},neq(){return q},order(){return q},or(){return q},not(){pins=true;return q},limit(){return q},in(){return q},then(resolve){resolve({data:name==='nex_conversations'?[{...threadData[4],recipient_id:'me',person:partner}]:name==='nex_dm_inbox'?[{...threadData[4],recipient_id:'me'}]:name==='nex_room_members'?[{user_id:'me'},{user_id:'p1'}]:name==='nex_profiles'?[partner,me]:name==='nex_messages'?pins?[]:[...threadData].reverse():name==='nex_feed'?postsQA:name==='nex_reads'?[{seen:postTime}]:name==='nex_reactions'?[{actor:'p1',dm:'m3',mark:'❤️'}]:[]})}};
 return q
}};
user=profile=me;setAccess(true);
chats=[{person:partner,last:threadData.at(-1)}];onlinePeople.add(partner.id);
fetchFile=async()=>{const rate=8000,n=rate*7,a=new ArrayBuffer(44+n*2),v=new DataView(a);
 const str=(at,s)=>[...s].forEach((l,i)=>v.setUint8(at+i,l.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
 return URL.createObjectURL(new Blob([a],{type:'audio/wav'}))};
openPeer(partner);
window.testRecovery=recoveryPanel;
window.uploads=[];
sb.storage={from:()=>({upload:async(path,blob)=>{window.lastUpload=blob;window.uploads.push({type:blob.type,size:blob.size});return {}}})};
window.rich17=rich;window.theme17=()=>themeEditor(marks);window.apps17=()=>services({sb,user,plus,people:()=>[partner]});window.sent=[];
sb.auth={mfa:{listFactors:async()=>({data:{totp:[]}})}};
const savedQA=[];
window.seenQA=[];
window.anotherStory=async()=>{
 postsQA.unshift({...postsQA[0],id:'s4',body:'Новая история'});
 await loadStories()
};
window.reloadStories=async()=>{resetStories();await loadStories()};
window.showRelease=showRelease;
window.reviewQA=()=>{sessions=[{sid:crypto.randomUUID(),confirmed:false,here:true,started:postTime}];drawLogins()};
const otherRPC=sb.rpc;
sb.rpc=(name,args)=>name==='nex_devices'&&args.decision==='seen'?Promise.resolve({data:{seen:true}}):name==='nex_devices'?Promise.resolve({data:{sessions:sessions.map(d=>({...d,confirmed:d.confirmed||args.decision==='confirm'&&args.sid===d.sid}))}}):otherRPC(name,args);
window.checkVisitQA=minutes=>{visit={visited:new Date(Date.now()-minutes*60000).toISOString()};statusLine();return $('#peer-username').textContent};
const folderQA=[];
const origFrom=sb.from;
sb.from=name=>{
 const q=origFrom(name);
 if(name==='nex_story_reads'){
  q.insert=async row=>{window.seenQA.push(row.story_id);return {}};
  q.then=resolve=>resolve({data:window.seenQA.map(story_id=>({story_id}))});return q
 }
 if(name==='nex_saved'){
  q.insert=async row=>{savedQA.unshift({id:'s'+savedQA.length,created_at:postTime,...row,direct:threadData.find(m=>m.id===row.dm)});return {}};
  q.then=resolve=>resolve({data:[...savedQA]});return q
 }
 if(name==='nex_messages')q.update=fields=>{
  let id;
  return {eq(k,v){if(k==='id')id=v;return this},select(){return this},async single(){const m=threadData.find(x=>x.id===id);Object.assign(m,fields);return {data:{id}}}}
 };
 if(name==='nex_folders'){
  const single={select(){return this},single:async()=>({data:{id:'qa'}})};
  q.insert=row=>{folderQA.push({...row,id:'qa'});return single};
  q.then=resolve=>resolve({data:[...folderQA]});return q
 }
 q.insert=async row=>{window.sent.push(row);return {}};
 q.maybeSingle=async()=>({data:name==='nex_official_posts'?{photo:me.avatar_url,gallery:[partner.avatar_url]}:partner});
 return q
};
personal=personalChats({db:sb,actor:me.id,valid:()=>unlocked,refresh:repaintPersonal,encodeAvatar,postImage,preview,fullDate,jump:()=>{}});
renderChats();
window.showMedia=async()=>{
 const originalFile=fetchFile;
 const sample=await make(2,0);
 const recorded=URL.createObjectURL(window.lastUpload);
 fetchFile=async m=>m.media==='round'?recorded:m.media==='photo'?sample:originalFile(m);
 for(const media of ['photo','round'])threadData.push({id:'m'+media,sender_id:'me',body:media,media,created_at:postTime});
 await loadThread();
};
window.group=()=>{const r={id:'g1',owner_id:'me',kind:'group',avatar_url:partner.avatar_url,title:'Прогулки по Москве',stats:{members:2,online:2,manager:true}};rooms=[r];openRoom(r);return roomInfo()};
const make=async(n,i)=>{
  const image=new Image(),canvas=document.createElement('canvas');
  canvas.width=canvas.height=240;
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stickerArt(n,i).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '));
  await image.decode();const ctx=canvas.getContext('2d');ctx.fillStyle=['#dddafa','#ffe3cc','#bbefe1','#ffe5ef','#e1dcf8','#fff0c4','#d9eaff','#f8e3cc'][n];ctx.fillRect(0,0,240,240);ctx.drawImage(image,0,0,240,240);return canvas.toDataURL('image/jpeg',.91)
 };
 window.makePhoto=make;
 window.stories=async()=>{
 me.avatar_url=await make(0,0);partner.avatar_url=await make(1,1);
 $('#account-btn').innerHTML=avatar(profile)+'<span>'+esc('@'+profile.username)+'</span>';
 label('Подключено к NEX');renderChats();
 for(const x of postsQA.filter(x=>x.story)){x.has_photo=true;x.photo=await make(1,1)}
 await loadStories();
};
window.incomingQA=onIncoming;
window.albumsQA=()=>{
 replacePosts([{id:927,title:'Тестовая публикация',body:'Новый альбом',photo_version:'uuid',gallery_size:1,created_at:postTime}]);
 officialChanged('ready');
};
window.captionQA=async()=>{
 const v=document.querySelector('.video-round'),photo=document.querySelector('[data-message=mphoto] img');
 threadData.push({id:'mcaption',sender_id:'p1',body:'До встречи в парке!',media:'photo',created_at:postTime});
 await loadThread();
 return {video:v===document.querySelector('.video-round'),photo:photo===document.querySelector('[data-message=mphoto] img')}
};
window.openFolder=()=>editFolder();
window.resetDialog=()=>{openPeer(partner);return loadThread()};
window.draftQA=async()=>{
 const input=$('#message-body');
 input.value='Вечером дома';
 openPeer({...partner,id:'p2',username:'petr'});
 const blank=input.value;
 input.value='Другой черновик';
 await window.resetDialog();
 const saved=input.value;
 input.value='';
 return [blank,saved]
};
window.failStoryQA=()=>{
 const original=feedPhoto;
 let n=0;
 feedPhoto=async x=>{if(!n++)return null;feedPhoto=original;return partner.avatar_url}
};
window.addSecret=async()=>{threadData.push({id:'mH',body:'Скрытое сообщение',hidden_body:'Встречаемся в парке',sender_id:'me',created_at:postTime});await loadThread()};
window.showCard=()=>{threadData.push({id:'m6',sender_id:'me',body:profileLink(partner),created_at:postTime});return loadThread()};
`;
(async()=>{
 const testWebKit=process.env.NEX_ENGINE==='webkit';
 const b=testWebKit?await webkit.launch():await chromium.launch({...(process.env.LOCAL?{executablePath:'/tmp/chromium'}:{channel:'chrome'}),headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 await require('./together.cjs')();
 await require('./services.cjs')(b,testWebKit);
 await require('./personal.cjs')(b,testWebKit);
 const page=await b.newPage({...(testWebKit?devices['iPhone 13']:{}),viewport:{width:414,height:810},hasTouch:true,colorScheme:'dark',deviceScaleFactor:1.6,reducedMotion:'reduce',serviceWorkers:'block',timezoneId:'Europe/Moscow'});
 page.setDefaultTimeout(4500);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,280))});
 await page.addInitScript(()=>localStorage.setItem('nex.storage.choice.1','required'));
 let guest=false;
 await page.route(/^https?:/,async r=>{
  const u=new URL(r.request().url());
  if(u.href==='https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')return r.fulfill({contentType:'text/javascript',body:qrBundle,headers:{'Access-Control-Allow-Origin':'*'}});
  if(guest&&u.pathname.includes('supabase-js')){
   await new Promise(resolve=>setTimeout(resolve,900));
   return r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'export function createClient(){return {auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:fn=>fn("INITIAL_SESSION",null)}}}'})
  }
  if(u.origin!=='https://nex.invalid')return r.abort();
  const file=u.pathname.slice(1)||'index.html';
  if(!/^[a-z0-9._/-]+$/.test(file)||file.includes('..')||!fs.existsSync(file))return r.abort();
  if(!guest&&file==='messenger.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace(/boot\(\);\s*$/,fixture+longThread.fixture)});
  return r.fulfill({path:file})
 });
 fs.mkdirSync('screenshots',{recursive:true});
 async function shot(key){
  const img=await page.screenshot({path:'screenshots/'+key+'.jpg',type:'jpeg',quality:81});
  const data=img.toString('base64');
  for(let i=0;i<data.length;i+=3200)console.log('NEXSHOT-'+key+' '+data.slice(i,i+3200));
 }
 await page.addInitScript(()=>{
  const real=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(video,...r){
   if(video.id==='camera-preview')window.lastCrop=[video.videoWidth,video.videoHeight,...r];
   return real.call(this,video,...r)
  }
 });
 await page.goto('https://nex.invalid/');
 await longThread.run(page,testWebKit?null:shot);
 assert.deepEqual(await page.evaluate(()=>window.draftQA()),['','Вечером дома']);
 console.log('Chat drafts isolated in memory passed');
 if(process.env.HISTORY_ONLY){await b.close();return}
 if(testWebKit){
  await page.waitForSelector('#peer-avatar.present');
  const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:810});
   await fit();
   const center=await page.locator('#peer-avatar').evaluate(el=>{
    const a=el.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(el);
    const t=r.getBoundingClientRect();return Math.abs(a.x+a.width/2-t.x-t.width/2);
   });
   assert(center<2,'avatar off center by '+center);
   await page.locator('#attach-btn').tap();
   await page.waitForSelector('dialog.media-picker[open]');
   await fit();
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.locator('[data-pick=image] input').tap()]);
   await picker.setFiles([]);
   assert(await page.locator('.media-picker[open]').isVisible());
   await page.locator('.picker-close').tap();
  }
  await page.locator('#mic-btn').tap();
  await page.waitForSelector('#float-hint');
  await page.locator('#float-hint').waitFor({state:'detached'});
  await page.locator('[data-nex=back]').tap();
  await page.evaluate(()=>window.stories());
  await page.locator('[data-author=p1]').tap();
  await page.waitForSelector('.story-view');
  assert.equal(await page.locator('#stories-bar [data-author=p1]').getAttribute('data-seen'),'1');
  await page.locator('#account-dialog [aria-label="Закрыть"]').tap();
  await page.evaluate(()=>window.reviewQA());
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:810});
   await page.evaluate(()=>window.reviewQA());
   await page.locator('#service-row').tap();
   await page.waitForSelector('.service-channel [data-review=confirm]');
   await fit();assert(await page.locator('.news-channel').isHidden());
   await page.locator('.service-channel [data-action=back]').tap();
   await page.waitForSelector('#service-row');
   await page.locator('#channel-row').tap();
   assert(await page.locator('#login-checks').isHidden());
   await page.locator('.news-channel [data-action=back]').tap();
  }
  console.log('WebKit private channel isolation, back and story mark passed');
  await page.locator('.mobile-nav [data-action=settings]').tap();
  await page.locator('#settings-panel [data-nex=devices]').tap();
  assert.equal(await page.locator('.device-card strong').innerText(),'iPhone · Safari');
  await page.locator('#account-dialog [data-action=settings]').tap();
  await page.locator('[data-nex=edit-profile]').tap();
  await page.locator('[name=hex_color]').fill('#5071ad');
  assert.equal(await page.locator('#nex-profile').getAttribute('data-color'),'#5071ad');
  await fit();
  await page.locator('#account-dialog [data-action=settings]').tap();
  await page.locator('[data-action=language]').tap();
  await page.locator('[data-code=en]').tap();
  await page.waitForFunction(()=>document.querySelector('#settings-panel h2').innerText==='Language');
  await page.locator('#settings-panel [data-action=settings]').tap();
  await page.locator('[data-action=appearance]').tap();
  await page.locator('[data-theme=mint]').tap();
  await fit();
  assert(!errors.length);
  console.log('WebKit mobile widths, avatar centering, media sheet, toast expiry, devices, custom color, language and theme passed');
  await b.close();return
 }
 const links=await page.evaluate(()=>{
  const t=document.createElement('div');t.innerHTML=window.rich17('Сайт https://example.com/a?q=1&b=2. ||тест|| <img onerror=alert()> javascript:alert(1) http://example.com, www.example.com');
  return [t.querySelectorAll('a').length,t.querySelectorAll('[data-risk]').length,t.querySelector('a').href,t.querySelectorAll('img').length,t.querySelector('.nx-spoiler').textContent]
 });
 assert.deepEqual(links,[3,1,'https://example.com/a?q=1&b=2',0,'тест']);
 await page.evaluate(()=>window.theme17());
 await page.locator('.nx-fields [name=reaction]').selectOption('🔥');
 await page.locator('.pulse-dialog .dismiss').last().click();
 await page.evaluate(()=>window.apps17());
 assert.equal(await page.locator('.nx-app button').count(),9);
 await shot('tools');await page.locator('.nx-app button').last().click();
 await page.locator('.nx-fields input[type=number]').nth(0).fill('1200');
 await page.locator('.nx-fields input[type=number]').nth(1).fill('3');
 assert((await page.locator('.nx-fields').last().textContent()).includes('400.00'));
 await page.evaluate(()=>document.querySelectorAll('.pulse-dialog').forEach(el=>el.close()));
 console.log('NEX 17 clickable URLs, unsafe markup, spoilers, reaction settings and mini app passed');
 await page.waitForSelector('.wave-toggle');
 assert.match(await page.evaluate(()=>window.checkVisitQA(60)),/1 час назад/);
 assert.match(await page.evaluate(()=>window.checkVisitQA(5)),/5 минут назад/);
 assert.doesNotMatch(await page.evaluate(()=>window.checkVisitQA(1460)),/минут|час/);
 await page.evaluate(()=>window.resetDialog());
 await page.waitForSelector('#peer-avatar.present');
 assert(await page.locator('#peer-avatar.present').count());
 await page.waitForSelector('.reactions button');
 await page.waitForFunction(()=>document.querySelector('.wave-info small')?.textContent==='0:07');

 await page.locator('.wave-toggle').click();
 await page.waitForSelector('.wave-toggle[aria-label="Пауза"]');
 await page.locator('.speed').click();
 assert.equal(await page.locator('.speed').textContent(),'1.5×');
 await page.locator('.wave-toggle').click();
 await page.locator('[data-message=m3] .private-bubble').click({button:'right'});
 await page.waitForSelector('#msg-menu [data-cmd=forward]');

 await page.locator('[data-cmd=reply]').click();
 assert(await page.locator('#reply-bar').isVisible());
 await page.locator('#reply-bar').click();
 await page.locator('#message-body').fill('Черновик');
 const edit=page.locator('[data-message=m3] .private-bubble');
 await edit.click({button:'right'});await page.locator('[data-cmd=edit]').click();
 assert.equal(await page.locator('dialog[open]').count(),0);
 await page.locator('#message-body').fill('Встречаемся у входа?');
 await page.locator('#message-form.is-editing .send-btn').click();
 await page.waitForFunction(()=>document.querySelector('#message-body').value==='Черновик');
 assert((await edit.innerText()).includes('Встречаемся у входа?'));
 await page.locator('#message-body').fill('');
 await edit.click({button:'right'});await page.locator('[data-cmd=favorite]').click();
 console.log('Relative status, inline edit and draft restore passed');
 await page.locator('#peer-name').click();
 await page.waitForSelector('.feed-post');

 assert.equal(await page.locator('[data-social=qr]').count(),0);
 await page.locator('[data-tab=voice]').click();
 await page.waitForSelector('.shared-card');
 assert.equal(await page.locator('.shared-card').count(),1);
 await page.waitForSelector('.shared-player .wave-toggle');
 await page.locator('#account-dialog').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('voices');
 const decoded='https://martinmefik1.github.io/NEX/?u=alice';
 await page.locator('[data-social=share]').click();
 await page.locator('[data-dest="0"]').click();
 await page.locator('#forward-send').click();
 assert.equal(await page.evaluate(()=>window.sent[0].body),decoded);
 await page.evaluate(()=>window.showCard());
 await page.waitForSelector('.contact-card .person-avatar');
 assert((await page.locator('.contact-card').innerText()).includes('Алиса'));
 await page.locator('#nex-notice button').last().click();
 await page.locator('#nex-notice').waitFor({state:'hidden'});
 await page.locator('#private-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);

 await page.locator('.contact-card').click();
 await page.waitForSelector('.feed-post');
 console.log('Profile QR, internal send and opening card passed');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.locator('#attach-btn').click();
 await page.waitForSelector('dialog.media-picker[open]');

 await page.locator('.media-picker section>p').click();
 assert(await page.locator('.media-picker').isVisible());
 await page.locator('.picker-close').click();
 await page.locator('#mic-btn').click();
 assert(await page.locator('#float-hint').isVisible());
 assert((await page.locator('#mic-btn').getAttribute('aria-label')).includes('кружка'));
 await page.locator('#mic-btn').click();
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 for(const video of [false,true]){
  const btn=page.locator('#mic-btn');
  if(video)await btn.tap();
  const box=await btn.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await touch('touchStart',x,y);
  await page.waitForSelector('#voice-bar');
  assert.equal(await page.locator('#camera-preview').isVisible(),video);
  await touch('touchMove',x,y-85);
  await touch('touchEnd');
  await page.waitForSelector('#voice-send');
  if(video){
   await page.locator('#rec-pause').click();
   assert.equal(await page.locator('#rec-pause').textContent(),'Продолжить');
   await page.locator('#rec-pause').click();
   assert.equal(await page.locator('#rec-pause').textContent(),'Пауза');
   const rec=await page.locator('#camera-preview').boundingBox();
   assert(rec.height>=805&&rec.width>=410);
   await page.locator('#flip-camera').click();
   await page.waitForSelector('#flip-camera:enabled');
   console.log('Fullscreen camera and flip passed')
  }
  await page.locator('#voice-cancel').click();
  await page.locator('#voice-bar').waitFor({state:'hidden'});
  console.log('Record / lock / cancel passed',video)
  await touch('touchStart',x,y);
  await page.waitForSelector('#voice-bar');
  await page.waitForTimeout(750);
  await touch('touchEnd');
  await page.waitForFunction(v=>window.sent.some(m=>m.media===v),video?'round':'voice');
  const clip=await page.evaluate(()=>window.uploads.at(-1));
  assert(clip.size>100&&clip.type.startsWith(video?'video/':'audio/'));
  console.log('Release to send passed',clip.type)
 }
 const crop=await page.evaluate(()=>window.lastCrop);
 const [w,h,x,y,sw,sh]=crop;
 assert(Math.abs(x+sw/2-w/2)<1&&Math.abs(y+sh/2-h/2)<1&&Math.abs(sw-sh)<1);
 assert(Math.abs(sw-414/Math.max(414/w,810/h))<1);
 await page.evaluate(()=>window.showMedia());
 await page.locator('#private-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);
 await page.waitForSelector('.media-slot img');
 await page.waitForFunction(()=>document.querySelector('.video-round')?.readyState>=2);
 for(const media of ['round','photo']){
   const style=await page.locator('[data-message=m'+media+'] .private-bubble').evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).padding]);
   assert.deepEqual(style,['rgba(0, 0, 0, 0)','0px'])
 }
 await page.waitForFunction(()=>{const v=document.querySelector('.video-round');return v.muted&&!v.paused&&v.loop});
 await page.locator('.video-round').click();
 assert(await page.locator('.listening .video-round').evaluate(v=>!v.muted&&!v.loop));
 await page.waitForSelector('#playback [data-pause]');
 await page.locator('#playback [data-pause]').click();
 assert(await page.locator('.listening .video-round').evaluate(v=>v.paused));
 await page.locator('#playback [data-speed]').click();
 assert.equal(await page.locator('.listening .video-round').evaluate(v=>v.playbackRate),1.5);
 await shot('mini');
 await page.locator('#playback [data-stop]').click();
 assert.deepEqual(await page.evaluate(()=>window.captionQA()),{video:true,photo:true});
 await page.waitForSelector('[data-message=mcaption] img');
 assert.equal(await page.locator('[data-message=mcaption] .photo-caption').innerText(),'До встречи в парке!');
 await page.locator('[data-message=mcaption] img').click();
 assert.equal(await page.locator('.viewer-caption').innerText(),'До встречи в парке!');
 await page.locator('.lightbox .dismiss').click();
 await page.locator('#peer-name').click();
 await page.locator('[data-tab=round]').click();
 await page.waitForSelector('.shared-player .video-round');
 await page.waitForFunction(()=>document.querySelector('.shared-player .video-round').readyState>=2);
 await page.locator('#account-dialog').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('rounds');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 console.log('Recipient caption, stable media nodes, silent previews and shared players passed');
 await page.locator('.sticker-toggle').click();
 assert.equal(await page.locator('[data-pack]').count(),8);
 await page.locator('[data-pack="7"]').click();await page.waitForSelector('.sticker-grid [aria-label^="Турбо"]');
 await shot('stickers');
 await page.locator('.sticker-toggle').click();
 console.log('Eight animated sticker packs passed');
 await page.locator('#message-body').fill('До встречи');
 await page.evaluate(()=>{window.lastPhoto=document.querySelector('[data-message=mcaption] img')});
 await page.locator('.send-btn').click();
 await page.waitForFunction(()=>window.sent.some(m=>m.body==='До встречи'));
 assert(await page.evaluate(()=>document.activeElement.id==='message-body'&&window.lastPhoto===document.querySelector('[data-message=mcaption] img')));
 console.log('Composer focus and received photo preserved after sending');
 await page.locator('#attach-btn').click();
 await page.locator('[data-pick=camera]').click();
 await page.locator('.shutter:enabled').click();
 await page.waitForSelector('.media-preview img');
 await page.locator('.caption-panel textarea').fill('До встречи в парке!');
 await page.locator('.blur-toggle input').check();
 await shot('caption');
 await page.locator('.picker-buttons .form-primary').click();
 await page.waitForFunction(()=>window.sent.some(m=>m.media==='photo'&&m.body==='Скрытое сообщение'&&m.hidden_body==='До встречи в парке!'));
 console.log('Photo caption with spoiler passed');
 await page.locator('#attach-btn').click();
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('[data-pick=file]').click()]);
 await chooser.setFiles({name:'Note.txt',mimeType:'text/plain',buffer:Buffer.from('test')});
 assert.equal(await page.locator('.clip-meta strong').innerText(),'Note.txt');
 await page.locator('.picker-close').click();
 console.log('Camera photo and document preview passed');
 await page.evaluate(()=>window.resetDialog());
 await page.waitForSelector('.media-slot img');
 await page.waitForTimeout(320);
 const gap=await page.locator('#private-scroll').evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight);
 assert(gap<4,'last message gap '+gap);
 await page.locator('#private-scroll').evaluate(el=>{el.dispatchEvent(new WheelEvent('wheel',{deltaY:-90}));el.scrollTop=0});
 await page.waitForTimeout(150);
 assert.equal(await page.locator('#private-scroll').evaluate(el=>el.scrollTop),0);
 console.log('Reopen + image load follow bottom and manual scroll passed');
 await page.evaluate(()=>{
  window.patterns=[];window.tones=[];
  Object.defineProperty(navigator,'vibrate',{configurable:true,value:x=>{window.patterns.push(x);return true}});
  const original=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args){window.tones.push(this.context.state);return original.apply(this,args)}
 });
 await page.evaluate(()=>window.incomingQA({id:'i0',sender_id:'p1',silent:true,body:'Тихо'},'dm'));
 assert.equal(await page.evaluate(()=>window.tones.length+window.patterns.length),0);
 await page.evaluate(()=>window.incomingQA({id:'i1',sender_id:'p1',body:'Добрый день'},'dm'));
 await page.waitForFunction(()=>window.tones.length>0);
 assert(!(await page.locator('#nex-notice').isVisible()));
 await page.evaluate(()=>window.incomingQA({id:'i2',sender_id:'p2',body:'Скрытое сообщение',hidden_body:'Не показывать'},'dm'));
 await page.waitForFunction(()=>window.tones.length===3);
 assert.deepEqual(await page.evaluate(()=>window.patterns),[[28],[70,50,90]]);
 assert.deepEqual(await page.evaluate(()=>window.tones),['running','running','running']);
 assert(!(await page.locator('#nex-notice').innerText()).includes('Не показывать'));
 await page.locator('.notice-close').click();
 console.log('Web Audio running, vibration API calls, no in-chat banner and hidden preview passed');
 await page.locator('#thread-find').click();
 await page.locator('.pulse-search').fill('гулять');
 await page.waitForSelector('.history-results mark');
 await shot('search');
 await page.locator('.history-results button').first().click();
 await page.waitForSelector('[data-message=m1] mark');
 await page.locator('#message-body').fill('Встречаемся в парке');
 const boxSend=await page.locator('.send-btn').boundingBox();
 await touch('touchStart',boxSend.x+18,boxSend.y+18);
 await page.waitForSelector('.send-options');
 await touch('touchEnd');
 await page.waitForTimeout(180);
 assert.equal(await page.evaluate(()=>window.sent.some(m=>[m.body,m.hidden_body].includes('Встречаемся в парке'))),false);
 assert(await page.locator('.send-options').isVisible());
 await shot('send');
 await page.locator('[data-send-mode=eye]').click();
 await page.waitForFunction(()=>window.sent.some(m=>m.hidden_body==='Встречаемся в парке'&&m.body==='Скрытое сообщение'));
 await page.evaluate(()=>window.addSecret());
 await shot('secret');await page.locator('.lift-blur').click();
 assert(await page.locator('.secret.opened').isVisible());
 await page.evaluate(()=>window.resetDialog());
 await page.waitForSelector('[data-message=mH]');
 assert.equal(await page.locator('.lift-blur').count(),0);
 await page.locator('#message-body').fill('Тихое сообщение');
 await page.locator('#message-form .send-btn').click({button:'right'});
 await page.locator('[data-send-mode=quiet]').click();
 await page.waitForFunction(()=>window.sent.some(m=>m.silent&&m.body==='Тихое сообщение'));
 await page.locator('#message-body').fill('Напоминание');
 await page.locator('.send-btn').click({button:'right'});
 await page.locator('[data-send-mode=clock]').click();
 await page.locator('.plan-message button').click();
 await page.waitForFunction(()=>window.sent.some(m=>m.due&&m.body==='Напоминание'));
 console.log('Search, highlights, hidden text and delayed delivery request passed');
 for(const hide of [false,true]){
  await page.locator('[data-message=m3] .private-bubble').scrollIntoViewIfNeeded();
  await page.locator('[data-message=m3] .private-bubble').click({button:'right'});
  await page.locator('#private-scroll').evaluate(box=>{box.scrollTop+=12;box.dispatchEvent(new Event('scroll'))});
  await page.locator('#msg-menu [data-cmd=forward]').click();
  await page.locator('[data-dest]').first().click();
  if(hide)await page.locator('#hide-author').check();
  await page.locator('#forward-send').click();
  assert.equal(await page.evaluate(()=>window.sent.at(-1).forward_ref),'m3');assert.equal(await page.evaluate(()=>!!window.sent.at(-1).anonymous_forward),hide);
 }
 console.log('Forward with and without original identity passed');
 await page.locator('[data-nex=back]').click();
 await page.evaluate(()=>window.stories());
 await page.waitForSelector('[data-author=p1]');
 await page.locator('#float-hint').waitFor({state:'detached'});
 await page.waitForSelector('#stories-bar img');
 await shot('stories');
 await page.locator('[data-author=p1]').click();
 await page.waitForSelector('.story-view .story-bed img');
 const rings=page.locator('#stories-bar [data-author=p1]');
 assert.equal(await rings.getAttribute('data-seen'),'1');
 await page.waitForTimeout(360);await shot('reader');
 assert(await page.locator('.story-view').evaluate(el=>el.clientHeight>innerHeight*.95));
 await page.locator('.story-pause').click();assert.equal(await page.locator('.story-pause').getAttribute('aria-label'),'Воспроизвести');
 await page.locator('.story-tap.next').click();await page.waitForSelector('.story-view .story-bed img');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 assert.equal(await rings.getAttribute('data-seen'),'2');
 await rings.click();await page.waitForSelector('.story-view .story-bed img');
 assert.equal(await rings.getAttribute('data-seen'),'3');
 assert.equal(await page.locator('.story-description p').textContent(),'Вечерняя прогулка ✨');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.evaluate(()=>window.reloadStories());
 assert(await rings.evaluate(b=>b.classList.contains('viewed')));
 await page.evaluate(()=>window.reviewQA());
 await shot('viewed');
 await page.evaluate(()=>window.anotherStory());
 assert(!await rings.evaluate(b=>b.classList.contains('viewed')));
 await page.evaluate(()=>window.failStoryQA());
 await rings.click();await page.waitForSelector('.story-retry');
 assert.equal(await rings.getAttribute('data-seen'),'4');
 await page.locator('.story-retry').click();await page.waitForSelector('.story-view .story-bed img');
 assert.equal(await page.locator('.story-description p').textContent(),'Новая история');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 assert.deepEqual(await page.evaluate(()=>window.seenQA),['s3','s2','s','s4']);
 console.log('Story marks, resume, sync, retry and new-frame reset passed');
 await page.evaluate(()=>window.showRelease());
 await page.waitForSelector('dialog.release-news');
 await page.locator('dialog.release-news .form-primary').click();
 await page.evaluate(()=>window.showRelease());
 await page.waitForSelector('dialog.release-news',{state:'detached'});
 assert.equal(await page.evaluate(()=>localStorage.getItem('nex.seen.update')),await page.locator('.sidebar-footer .version').innerText());
 await page.locator('#nex-notice .notice-main').click();
 await page.waitForSelector('.service-channel #login-checks button[data-review=confirm]');
 await page.locator('.service-channel [data-action=back]').click();
 await page.waitForSelector('#channel-row');
 await page.evaluate(()=>window.albumsQA());
 await page.locator('#channel-row').click();
 await page.locator('[data-album]').click();
 await page.waitForSelector('.enlarged img');
 assert(await page.locator('.enlarged div').isHidden());
 assert.equal(await page.locator('.enlarged span').textContent(),'1 / 1');
 await page.locator('.pulse-dialog .dismiss').click();
 assert(await page.locator('#login-checks').isHidden());
 await page.locator('.news-channel [data-action=back]').click();
 console.log('Each news post has an individual photo');
 await page.evaluate(()=>window.reviewQA());
 assert.equal(await page.locator('#login-checks button').count(),2);
 await page.locator('#service-row').click();
 await page.waitForSelector('#login-checks button[data-review=confirm]');
 assert(await page.locator('.news-channel').isHidden());
 assert.equal(await page.evaluate(()=>location.hash),'#service');
 await page.waitForTimeout(275);await shot('service');
 assert(await page.locator('#service-unread').isHidden());
 assert(await page.locator('#login-checks button[data-review=confirm]').isVisible());
 await page.locator('#login-checks [data-review=confirm]').click();
 await page.waitForSelector('#login-checks .approved');
 assert(await page.locator('#service-unread').isHidden());
 assert.equal(await page.locator('#login-checks [data-review=confirm]').count(),0);
 await page.locator('#login-checks [data-review=end]').click();
 await page.waitForSelector('.pulse-dialog .form-primary');
 await page.locator('.pulse-dialog .dismiss').click();
 assert(await page.locator('#login-checks .approved').isVisible());
 console.log('Login approval clears pending count, sign-out confirmation can be cancelled');
 await page.locator('.service-channel [data-action=back]').click();
 await page.waitForSelector('#service-row');
 await page.fill('#chat-search','безопасность аккаунта');
 assert(await page.locator('#service-row').isVisible());
 await page.fill('#chat-search','NEX NEWS');
 assert(await page.locator('#service-row').isHidden());
 assert(await page.locator('#channel-row').isVisible());
 await page.fill('#chat-search','');
 console.log('NEX security channel, account badge, NEX NEWS, back and search passed');
 await page.locator('.real-chat[data-nex=peer]').click({button:'right'});
 await page.waitForSelector('#msg-menu [data-cmd=pin]');
 await page.keyboard.press('Escape');
 await page.locator('#account-btn').click();
 await page.locator('[data-social=edit]').click();
 const pickLocal=async selector=>{
  await page.locator(selector).click();
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),page.locator('[data-pick=image]').click()]);
  await dialog.setFiles('icons/icon-192.png');
  await page.waitForSelector('.media-preview img');
  await page.waitForSelector('.frame-controls input');
  await page.locator('.frame-controls input').fill('1.2');
  if(selector.includes('avatar'))await shot('crop');
  await page.locator('.picker-buttons .form-primary').click()
 };
 await pickLocal('[data-photo-for=cover]');
 await page.waitForSelector('.profile-editor.has-cover');
 await page.locator('[data-clear-cover]').click();
 await pickLocal('[data-photo-for=avatar]');
 await page.waitForFunction(()=>!!document.querySelector('#nex-profile').avatarData);
 console.log('Profile cover and custom avatar preview passed');
 const grad=()=>page.locator('.profile-editor').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
 const before=await grad();
 await page.locator('[name=profile_color][value=teal]').check();
 assert.notEqual(before,await grad());
 await page.locator('[name=hex_color]').fill('#ff7345');
 assert((await grad()).includes('255, 115, 69'));
 assert.equal(await page.locator('.profile-colors input:checked').count(),0);
 await page.locator('#account-dialog').evaluate(el=>el.scrollTop=0);

 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.locator('#account-btn').click();
 await page.locator('[data-social=qr]').click();
 await page.waitForSelector('.qr-profile a[download]');
 await page.addScriptTag({path:require.resolve('jsqr')});
 const ownDecoded=await page.locator('.qr-profile img').evaluate(async img=>{
  await img.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
  return jsQR(ctx.getImageData(0,0,1024,1024).data,1024,1024)?.data
 });
 assert.equal(ownDecoded,'https://martinmefik1.github.io/NEX/?u=nikita');
 await page.locator('[data-social=return]').click();
 await page.locator('[data-social=story]').click();


 const gridImages=await page.evaluate(()=>Promise.all([1,0,5,4,7,3,6].map((n,i)=>window.makePhoto(n,i%6))));
 const [multiple]=await Promise.all([page.waitForEvent('filechooser'),page.locator('[data-pick=image]').click()]);
 await multiple.setFiles(gridImages.map((url,i)=>({name:'NEX-'+i+'.jpg',mimeType:'image/jpeg',buffer:Buffer.from(url.split(',')[1],'base64')})));
 await page.waitForSelector('.tile.thumb img');
 await page.locator('#float-hint').waitFor({state:'detached'});
 assert(await page.locator('.tile.thumb').count()>=7);
 await shot('picker');
 await page.locator('[data-pick=video]').click();
 await page.locator('.shutter:enabled').click();
 await page.waitForTimeout(1000);
 await page.locator('.shutter.rolling').click();
 await page.waitForSelector('.media-preview video');
 await page.locator('.picker-buttons .form-primary').click();
 await page.waitForSelector('#story-video');
 await page.locator('#nex-feed textarea').fill('Вечер в парке');await page.locator('#nex-feed [type=submit]').click();
 await page.waitForFunction(()=>window.sent.some(m=>m.clip&&m.story&&m.body==='Вечер в парке'));
 console.log('Video story record, preview and save passed');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.evaluate(()=>window.testRecovery());
 assert((await page.locator('.security-status').textContent()).includes('Осталось кодов: 2'));
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.locator('[data-nex=find]').click();
 assert.equal(await page.locator('#account-dialog[open]').count(),0);
 await page.locator('.new-options [data-nex=saved]').click();
 await page.waitForSelector('.goto-saved');
 assert((await page.locator('.saved-list').innerText()).includes('Встречаемся'));
 await page.locator('#saved-thread textarea').fill('Отправить фотографии после прогулки');
 await page.locator('#saved-thread [type=submit]').click();
 await page.waitForSelector('.saved-list article:nth-child(2)');
 await page.waitForTimeout(320);await shot('saved');
 await page.locator('#saved-thread .back').click();
 await page.waitForSelector('.real-chat[data-nex=saved]');
 console.log('Private login card, update prompt, saved message and note passed');
 await page.locator('[data-nex=find]').click();
 await page.locator('[data-nex=create-group]').click();
 await pickLocal('[data-photo-for=room]');
 await page.waitForSelector('.room-photo img');
 assert.equal(await page.locator('[name=usernames]').count(),0);
 await page.fill('#nex-create-room [name=title]','Встреча');
 await page.click('#nex-create-room [type=submit]');
 await page.waitForSelector('#nex-create-room img');
 await page.locator('[name=usernames]').fill('@alice');
 await page.waitForTimeout(280);
 await page.locator('input[name=picked]').check();
 assert.equal(await page.locator('[name=usernames]').inputValue(),'');
 assert.equal(await page.locator('input[name=picked]:checked').count(),1);
 console.log('Member @ID and room photo selection passed');
 assert.equal(await page.locator('[name=usernames]').count(),1);
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.evaluate(()=>window.group());
 await page.waitForSelector('.room-person [data-kick]');
 await shot('group');
 await page.locator('.room-hero>img').click({position:{x:45,y:45}});
 await page.waitForSelector('.lightbox img');
 await page.locator('.lightbox .dismiss').click();
 await page.locator('[data-admin]').click();
 await page.waitForSelector('.pulse-dialog .form-primary');
 await page.locator('.pulse-dialog .dismiss').click();
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 if(await page.locator('[data-nex=back]').isVisible())await page.locator('[data-nex=back]').click();
 await page.locator('.mobile-nav [data-action=settings]').click();
 await page.evaluate(()=>Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}));
 await page.locator('#settings-panel [data-nex=devices]').click();
 const info=await page.locator('.device-card strong').innerText();
 assert.equal(info,'iPhone · Safari');
 await page.locator('#account-dialog [data-action=settings]').click();
 console.log('iPhone and Safari label from user agent passed');
 await page.locator('[data-action=flow]').click();
 await page.locator('[data-flow=compact]').check();
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.compact),'true');
 await page.locator('[data-flow=glass]').uncheck();
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.glass),'false');
 await page.locator('[data-flow=glass]').check();
 await page.locator('[data-flow=speech]').selectOption('ru');
 await shot('options');
 await page.locator('#settings-panel [data-action=settings]').click();
 await page.locator('[data-action=folders]').click();
 await page.locator('.my-folders button.form-primary').click();
 await page.locator('.folder-edit [name=title]').fill('Друзья');
 await page.locator('.folder-edit [value="dm:p1"]').check();
 await shot('folders');
 await page.locator('.folder-edit [type=submit]').click();
 await page.waitForSelector('.my-folders button.setting-row');
 await page.locator('#settings-panel [data-action=settings]').click();
 await page.locator('#settings-panel [data-nex=devices]').click();
 await page.locator('#account-dialog [data-nex=security]').click();
 await page.locator('#account-dialog [data-nex=change-password]').click();
 assert(await page.locator('#nex-new-password [name=code]').isVisible());
 assert.equal(await page.locator('#account-dialog [data-nex=account]').count(),0);
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.waitForSelector('#account-dialog [data-nex=change-password]');
 await page.locator('#account-dialog [aria-label="Назад"]').click();
 await page.waitForSelector('.device-card');
 await page.locator('#account-dialog [aria-label="Назад"]').click();
 await page.locator('[data-nex=notifications]').click();
 await page.waitForSelector('[data-flow=volume]');
 await page.locator('[data-flow=volume]').fill('36');
 assert.equal(await page.locator('.volume-control:has([data-flow=volume]) output').innerText(),'36%');
 await page.locator('#account-dialog [aria-label="Назад"]').click();
 console.log('Folder selection / save, volume, password recovery requirement, nested back passed');
 await page.locator('[data-action=appearance]').click();
 await page.locator('button[data-theme=wine]').click();
 await page.locator('#custom-accent').fill('#cc405e');
 assert.equal(await page.evaluate(()=>document.body.dataset.theme),'wine');
 assert.equal(await page.evaluate(()=>document.body.style.getPropertyValue('--chosen-accent')),'#cc405e');
 await page.locator('#settings-panel').evaluate(el=>el.scrollTop=0);

 await page.locator('#settings-panel [data-action=settings]').click();
 await page.locator('#settings-panel [data-action=language]').click();
 for(const [code,label] of Object.entries({en:'Language',de:'Sprache',fr:'Langue',es:'Idioma',tr:'Dil',ru:'Язык'})){
   await page.locator('[data-code='+code+']').click();
   await page.waitForFunction(text=>document.querySelector('#settings-panel h2')?.innerText===text,label);
   assert.equal(await page.evaluate(()=>document.documentElement.lang),code);
   assert.equal(await page.evaluate(()=>localStorage.getItem('nex.language')),code);
   if(code==='en')assert.equal(await page.locator('#chat-search').getAttribute('placeholder'),'Search chats, names or @ID');
 }
 console.log('Themes, custom accent, all six locales passed');
 await page.locator('#settings-panel [data-action=chat-home]').click();
 await page.waitForSelector('#settings-panel [data-nex=devices]');
 await page.locator('#settings-panel [data-action=chat-home]').click();
 await page.locator('.custom-folder').click();
 assert.equal(await page.locator('.real-chat').count(),1);
 assert(await page.locator('#channel-row').isHidden());
 assert(await page.locator('#service-row').isHidden());
 console.log('Custom folder filtering passed');
 guest=true;
 await page.goto('https://nex.invalid/?guest=1',{waitUntil:'domcontentloaded'});
 await page.locator('[data-nex=signup]').click();
 await page.waitForSelector('.register-bot .pal-head');
 await page.locator('[name=display_name]').fill('Проверка');
 await page.waitForTimeout(1200);
 assert.equal(await page.locator('[name=display_name]').inputValue(),'Проверка');
 assert(await page.locator('#app').isHidden());
 await page.locator('#nex-signup').evaluate(el=>el.previousElementSibling.querySelector('button').click());
 assert(await page.locator('#terms').isVisible());
 assert(!errors.length);
 console.log('NEX UI smoke passed');
 if(process.env.GITHUB_ACTIONS&&!process.env.LOCAL)await require('./published.cjs')(b);
 await b.close();
 if(!testWebKit&&!process.env.LOCAL)require('child_process').execFileSync(process.execPath,['tests/calls.cjs'],{stdio:'inherit',timeout:155000})
})().catch(e=>{console.error(e);process.exit(1)});

