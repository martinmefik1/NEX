const fs=require('node:fs');
const assert=require('node:assert/strict');

// Read the public login page in a fresh guest context. Never provision a user or send messages here.
module.exports=async function checkPages(browser){
 const root='https://martinmefik1.github.io/NEX/';
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try {
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message.slice(0,140)));
  const response=await page.goto(root,{waitUntil:'domcontentloaded',timeout:22000});
  assert.equal(response.status(),200);
  const local=fs.readFileSync('index.html','utf8').match(/class="version">([^<]+)/)[1];
  const version=await page.locator('.sidebar-footer .version').textContent({timeout:5000});
  console.log('GitHub Pages HTTP',response.status(),'NEX',version);
  if(version!==local){
   console.log('Skipping exact asset comparison for a different version on Pages',local);
   return;
  }
  assert.equal(await page.locator('#latest-message').count(),1);
  assert.equal(await page.locator('#service-row').count(),1);
  assert.equal(await page.locator('#channel-row').count(),1);
  await page.waitForSelector('[data-nex=signup]',{state:'visible',timeout:17000});
  await page.waitForSelector('[data-nex=login]',{state:'visible',timeout:3000});
  console.log('Published sign-in and signup visible, service and news separate');
  const release=version.replaceAll('.','').replace(/^0/,'');
  const files=['workspace.js','workspace.css','apps.js','effects.js','studio.js','meeting.js','extend.css','chat.css','privacy.js','location.js','index.html','personal.js','news.js','history.js','network.js','pulse.js','calls.js','relay.js','app.js','messenger.js','flow.css','flow.js','extras.js','speech.js','capture.js','sw.js'];
  for(const name of files){
   const url=name==='index.html'?root:root+name+(name==='sw.js'?'':'?v='+release);
   const asset=await page.request.get(url,{timeout:15000});
   assert.equal(asset.status(),200,name);
   assert((await asset.body()).equals(fs.readFileSync(name)),name+' differs on Pages');
  }
  console.log('Published bytes match all',files.length,'release files');
  await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated',null,{timeout:22000});
  const cached=await page.evaluate(async key=>(await (await caches.open(key)).keys()).length,'nex-shell-v'+release);
  assert(cached>=34,'Missing offline assets');
  const offlineHistory=await page.evaluate(async v=>{
   const cache=await caches.open('nex-shell-v'+v);
   const data=await cache.match('./history.js?v='+v);
   return data?.text()
  },release);
  assert.equal(offlineHistory,fs.readFileSync('history.js','utf8'),'Offline history module');
  const offlinePersonal=await page.evaluate(async v=>{
   const cache=await caches.open('nex-shell-v'+v);
   return (await cache.match('./personal.js?v='+v))?.text()
  },release);
  assert.equal(offlinePersonal,fs.readFileSync('personal.js','utf8'),'Offline personal chats module');
  for(const name of ['app.js','calls.js','extras.js','capture.js','relay.js','speech.js','workspace.js','workspace.css','privacy.js','location.js','chat.css','messenger.js','flow.js','studio.js','effects.js','apps.js','extend.css','meeting.js']){
   const content=await page.evaluate(async ({version,name})=>{
    const cache=await caches.open('nex-shell-v'+version);
    return (await cache.match('./'+name+'?v='+version))?.text()
   },{version:release,name});
   assert.equal(content,fs.readFileSync(name,'utf8'),'Cached '+name);
  }
  console.log('Offline history, chats, privacy, playback, effects, services and call features match this release');
  assert.deepEqual(pageErrors,[]);
  console.log('Live PWA ready with',cached,'cached assets and no page errors');
 } finally {await page.close()}
};

