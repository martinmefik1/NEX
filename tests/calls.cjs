const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),http=require('http');
const path=require('path');
(async()=>{
 const srv=http.createServer((req,res)=>{
 let f=decodeURI(req.url.split('?')[0]);if(f==='/favicon.ico'){res.writeHead(204);return res.end()}
 res.setHeader('content-type','text/javascript');
 if(f==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset=utf-8><title>NEX</title><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/pulse.css"><link rel="stylesheet" href="/flow.css"><body></body>')}
 const file='.'+f;if(!/^\/[a-z]+\.(js|css)$/.test(f)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 if(f.endsWith('.css'))res.setHeader('content-type','text/css');fs.createReadStream(file).pipe(res)
 });await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({channel:'chrome',args:['--no-sandbox','--allow-loopback-in-peer-connection','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 let sessions={},rows={};
 for(const id of ['a','b']){
  const p=sessions[id]=await b.newPage({viewport:{width:393,height:840}});
  p.on('pageerror',e=>console.log('Page error',e.message));
  p.on('console',m=>{console.log(m.text().slice(-240))});
  await p.exposeFunction('exchange',async(id,req)=>{
   if(req.act==='select')return {data:rows[req.id]||null};
   console.log('peers',id,req.act);const row=rows[req.id]=Object.assign(rows[req.id]||{caller:id,state:'ringing',expires_at:new Date(Date.now()+45000).toISOString()},req.data);
   const other=sessions[id==='a'?'b':'a'];setTimeout(()=>other.evaluate(row=>window.calls.receive(row),row).catch(()=>{}),60);return {data:row}
  });
  await p.addInitScript(()=>{
   const Native=window.RTCPeerConnection;
   window.RTCPeerConnection=class extends Native{
    constructor(opts){super(opts);window.connection=this}
   }
  });
  await p.goto('http://127.0.0.1:'+srv.address().port+'/');
  await p.evaluate(async id=>{
   const {calls}=await import('./calls.js');window.calls=calls;
   const client={from(){
    let req={act:'select'};return {insert(x){return exchange(id,{act:'insert',data:x,id:x.id})},update(x){req.act='update';req.data=x;return this},eq(k,v){if(k==='id')req.id=v;return this},select(){return this},gt(){return this},limit(){return this},maybeSingle(){return exchange(id,req)},single(){return exchange(id,req)},then(r){exchange(id,req).then(r)}}
   }};
   calls.start(client,id,async()=>({display_name:'Никита'}));
  },id)
 }
 const {a,b:other}=sessions;
 if(!process.env.ASRONLY){
  for(const video of [true,false]){
   await a.evaluate(video=>calls.dial({id:'b',display_name:'Алиса'},video),video);
   await other.waitForSelector('.answer-call',{timeout:14000});
   if(video){
    const img=await other.screenshot({type:'jpeg',quality:81});
    for(let i=0;i<img.length;i+=2400)console.log('NEXSHOT-ringing '+img.subarray(i,i+2400).toString('base64'))
   }
   await other.click('.answer-call');
   for(const p of [a,other]){
    await p.waitForFunction(async(video)=>{
     if(!window.connection||connection.connectionState!=='connected')return false;
     const stats=Array.from((await connection.getStats()).values()).filter(x=>x.type==='inbound-rtp'&&x.bytesReceived>0);
     if(!stats.some(x=>x.kind==='audio')||video&&!stats.some(x=>x.kind==='video'&&x.framesDecoded>0))return false;
     const el=document.querySelector('.far');return el&&!el.paused&&el.currentTime>.2&&(!video||el.videoWidth>0)&&el.srcObject.getAudioTracks()[0]?.readyState==='live'},video,{timeout:23000}).catch(async e=>{
     console.log('Media state',await p.evaluate(()=>[window.connection?.connectionState,document.querySelector('.call-line small')?.textContent,document.querySelector('.far')?.currentTime,document.querySelector('.far')?.paused,document.querySelector('.far')?.srcObject?.getTracks().map(t=>[t.kind,t.readyState,t.muted])]));
     throw e
    });
    if(video&&p===a){
     const img=await p.screenshot({path:'screenshots/call.jpg',type:'jpeg',quality:81});
     for(let i=0;i<img.length;i+=2400)console.log('NEXSHOT-call '+img.subarray(i,i+2400).toString('base64'))
    }
    await p.click('.mute-call');assert(await p.locator('.mute-call.off').count());await p.click('.mute-call')
   }
   await a.click('.end-call');await other.waitForSelector('.in-call',{state:'detached',timeout:4500});console.log('Two WebRTC peers connected, media flowing, mute and hangup passed',video)
  }
 }
 await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)})
