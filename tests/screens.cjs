const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
const fixture=`
const me={id:'me',display_name:'Никита',username:'nikita',profile_color:'violet'};
const partner={id:'p1',display_name:'Алиса',username:'alice',profile_color:'rose',status_text:'На связи',bio:'Снимаю город и собираю плейлисты для прогулок.'};
const postTime='2026-12-20T13:40:00Z';
const threadData=[
 {id:'m1',sender_id:'p1',body:'Привет! Идём гулять в парк?',created_at:postTime},
 {id:'m2',sender_id:'me',body:stickerLabel(0,0),created_at:postTime},
 {id:'m3',sender_id:'me',body:'Давай! Встречаемся у входа?',created_at:postTime},
 {id:'m4',sender_id:'p1',body:'Голосовое сообщение',media:'voice',created_at:postTime},
 {id:'m5',sender_id:'p1',body:'Я уже выхожу 😊',created_at:postTime}
];
const postsQA=[{id:'s',author:'p1',story:true,body:'Вечерняя прогулка ✨',created_at:postTime},{id:'s2',author:'p1',story:true,body:'Музыка дня 🎧',created_at:postTime},{id:'s3',author:'p1',story:true,body:'Планы на выходные',created_at:postTime},{id:'p',author:'p1',story:false,body:'Сегодня в парке особенно красиво. Кто со мной на прогулку?',created_at:postTime}];
sb={rpc:(name)=>name==='nex_code_state'?{maybeSingle:async()=>({data:{issued:3,remaining:2}})}:Promise.resolve({data:name==='nex_visit'?[{online:true}]:true}),from:(name)=>{
 let pins=false;
 const q={select(){return q},eq(){return q},neq(){return q},order(){return q},or(){return q},not(){pins=true;return q},limit(){return q},in(){return q},then(resolve){resolve({data:name==='nex_messages'?pins?[]:[...threadData].reverse():name==='nex_feed'?postsQA:name==='nex_reads'?[{seen:postTime}]:name==='nex_reactions'?[{actor:'p1',dm:'m3',mark:'❤️'}]:[]})}};
 return q
}};
user=profile=me;setAccess(true);
chats=[{person:partner,last:threadData.at(-1)}];onlinePeople.add(partner.id);
fetchFile=async()=>{const rate=8000,n=rate*7,a=new ArrayBuffer(44+n*2),v=new DataView(a);
 const str=(at,s)=>[...s].forEach((l,i)=>v.setUint8(at+i,l.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
 return URL.createObjectURL(new Blob([a],{type:'audio/wav'}))};
openPeer(partner);
window.testRecovery=recoveryPanel;
`;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const page=await b.newPage({viewport:{width:414,height:810},hasTouch:true,colorScheme:'dark',deviceScaleFactor:1.6,reducedMotion:'reduce',serviceWorkers:'block',timezoneId:'Europe/Moscow'});
 page.setDefaultTimeout(4500);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,280))});
 await page.addInitScript(()=>localStorage.setItem('nex.storage.choice.1','required'));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!=='https://nex.invalid')return r.abort();
  const file=u.pathname.slice(1)||'index.html';
  if(!/^[a-z0-9._/-]+$/.test(file)||file.includes('..')||!fs.existsSync(file))return r.abort();
  if(file==='messenger.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace(/boot\(\);\s*$/,fixture)});
  return r.fulfill({path:file})
 });
 fs.mkdirSync('screenshots',{recursive:true});
 async function shot(key){
  const img=await page.screenshot({path:'screenshots/'+key+'.jpg',type:'jpeg',quality:81});
  const data=img.toString('base64');
  for(let i=0;i<data.length;i+=3200)console.log('NEXSHOT-'+key+' '+data.slice(i,i+3200));
 }
 await page.goto('https://nex.invalid/');
 await page.waitForSelector('.wave-toggle');
 assert(await page.locator('#peer-avatar.present').count());
 await page.waitForSelector('.reactions button');
 await shot('chat');
 await page.locator('.wave-toggle').click();
 await page.waitForSelector('.wave-toggle[aria-label="Пауза"]');
 await page.locator('.speed').click();
 assert.equal(await page.locator('.speed').textContent(),'1.5×');
 await page.locator('.wave-toggle').click();
 await page.locator('[data-message=m3] .private-bubble').click({button:'right'});
 await page.waitForSelector('#msg-menu [data-cmd=forward]');
 await shot('reactions');
 await page.locator('[data-cmd=reply]').click();
 assert(await page.locator('#reply-bar').isVisible());
 await page.locator('#reply-bar').click();
 await page.locator('#peer-name').click();
 await page.waitForSelector('.feed-post');
 await shot('profile');
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.locator('#mic-btn').click();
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
  await page.locator('#voice-cancel').click();
  await page.locator('#voice-bar').waitFor({state:'hidden'});
  console.log('Record / lock / cancel passed',video)
 }
 await page.locator('[data-nex=back]').click();
 await page.locator('.real-chat').click({button:'right'});
 await page.waitForSelector('#msg-menu [data-cmd=pin]');
 await page.keyboard.press('Escape');
 await page.locator('#account-btn').click();
 await page.locator('[data-social=edit]').click();
 const grad=()=>page.locator('.profile-editor').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
 const before=await grad();
 await page.locator('[name=profile_color][value=teal]').check();
 assert.notEqual(before,await grad());
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.evaluate(()=>window.testRecovery());
 assert((await page.locator('.security-status').textContent()).includes('Осталось кодов: 2'));
 await page.locator('#account-dialog [aria-label="Закрыть"]').click();
 await page.locator('[data-nex=find]').click();
 await page.locator('[data-nex=create-group]').click();
 await page.locator('input[name=picked]').check();
 assert.equal(await page.locator('[name=usernames]').count(),1);
 assert(!errors.length);
 console.log('NEX UI smoke passed');
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
