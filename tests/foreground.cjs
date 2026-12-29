const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
(async()=>{
 const handlers={},shown=[],scope='https://martinmefik1.github.io/NEX/';
 let tabs=[];
 const context={self:{addEventListener:(type,fn)=>handlers[type]=fn,clients:{matchAll:async()=>tabs},registration:{scope,showNotification:(title,opt)=>shown.push([title,opt.body])}},URL,caches:{match:async()=>null}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),context);
 const push=()=>new Promise(resolve=>handlers.push({data:{json:()=>({title:'Чат',body:'Подпись'})},waitUntil:resolve}));
 tabs=[{url:scope+'#dm',visibilityState:'visible'}];await push();
 tabs=[{url:scope,visibilityState:'hidden'},{url:scope+'#settings',visibilityState:'visible'}];await push();
 assert.equal(shown.length,0);
 tabs=[{url:scope,visibilityState:'hidden'}];await push();assert.deepEqual(shown,[['Чат','Подпись']]);
 tabs=[];await push();assert.equal(shown.length,2);
 console.log('No foreground web push, background notifications passed');
 context.caches.match=async key=>key==='pin-active'?new Response('true'):null;
 await push();assert.deepEqual(shown.at(-1),['NEX','Новое сообщение']);
 let opened=0,ended=0;
 const touches=new EventTarget();
 const audio={window:{AudioContext:class{
  constructor(){opened++;this.state='running'}
  createBuffer(){return {}}
  createBufferSource(){return {connect(){},start(){}}}
  async close(){ended++;this.state='closed'}
 }},document:touches,navigator:{audioSession:{type:'auto'}},clearTimeout,setTimeout};
 const extras=fs.readFileSync('extras.js','utf8').split('export async function playTone')[0].replace(/^import .*$/gm,'').replace(/export /g,'');
 vm.runInNewContext(extras,audio);
 for(const key of ['pointerdown','pointerup','touchend','click','keydown','visibilitychange'])touches.dispatchEvent(new Event(key));
 assert.equal(audio.navigator.audioSession.type,'ambient');
 assert.equal(opened,0);
 audio.unlockSound();audio.unlockSound();audio.endCallAudio();
 assert.equal(opened,1);assert.equal(ended,1);
 audio.unlockSound();audio.endCallAudio();assert.equal(opened,2);assert.equal(ended,2);
 console.log('Private push preview, silent idle browsing, audio context lifecycle passed');
 let attempts=[];
 const network=fs.readFileSync('network.js','utf8').replace(/export /g,'');
 const ctx={URL,Request,Response,AbortController,setTimeout,clearTimeout,window:{dispatchEvent(){}},sessionStorage:{getItem(){},setItem(){}},CustomEvent:class{},fetch:async(url,opts)=>{
  attempts.push([url,opts.method]);
  if(!url.includes('functions.supabase.co')||opts.method==='POST')throw Error('offline');
  return new Response('[]',{status:200})
 }};
 vm.runInNewContext(network,ctx);
 const url='https://gngipfezkloewlwmpqer.supabase.co/rest/v1/nex_messages?limit=1';
 assert.equal(await (await ctx.nexFetch(url)).text(),'[]');
 assert.equal(attempts.length,2);assert.equal(attempts[1][0].split('/nex-route')[1],'/rest/v1/nex_messages?limit=1');
 attempts=[];await ctx.nexFetch(url);assert.equal(attempts.length,1);
 attempts=[];await assert.rejects(()=>ctx.nexFetch(url,{method:'POST',body:'{}'}));assert.equal(attempts.length,1);
 console.log('Read failover, route persistence and no replay after failed write passed')
})().catch(err=>{console.error(err);process.exit(1)})

