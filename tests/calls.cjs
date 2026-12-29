const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),http=require('http');
const path=require('path');
(async()=>{
 const srv=http.createServer((req,res)=>{
 let f=decodeURI(req.url.split('?')[0]);if(f==='/favicon.ico'){res.writeHead(204);return res.end()}
 res.setHeader('content-type','text/javascript');
 if(f==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset=utf-8><title>NEX</title><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/pulse.css"><link rel="stylesheet" href="/flow.css"><link rel="stylesheet" href="/extend.css"><body></body>')}
 const file='.'+f;if(!/^\/(?:[a-z]+\.(js|css)|vendor\/supabase-js\.js)$/.test(f)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 if(f.endsWith('.css'))res.setHeader('content-type','text/css');fs.createReadStream(file).pipe(res)
 });await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({...(process.env.LOCAL?{executablePath:'/tmp/chromium'}:{channel:'chrome'}),args:['--no-sandbox','--allow-loopback-in-peer-connection','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const live=process.env.NEX_FIXTURE&&JSON.parse(fs.readFileSync(process.env.NEX_FIXTURE,'utf8'));
 const people=[{id:'a',display_name:'София',username:'sofia'},{id:'b',display_name:'Никита',username:'nikita'},{id:'c',display_name:'Михаил',username:'mihail'},{id:'d',display_name:'Ольга',username:'olga'}];
 const sessions={},errors=[];let room;
 const snapshot=id=>room?{room:room.id,rev:room.rev,video:room.video,people:room.people,links:room.links.filter(l=>id===l.a||id===l.b).map(l=>({...l,ice:id===l.a?l.ib:l.ia}))}:null;
 function rpc(id,{op,rid,other_id:peer,packet}){
  if(op==='start')room={id:rid,people:[{id,name:people.find(p=>p.id===id).display_name,state:'joined'}],links:[],rev:0,video:packet.video};
  const person=room?.people.find(p=>p.id===id);
  if(op==='incoming'||op==='read'){
   if(!person)return op==='incoming'?null:{end:'ended'};
   return person.state==='ringing'?{ring:true,inviter:'a',video:room.video,room:room.id,rev:room.rev,remaining:48000}:snapshot(id)
  }
  if(op==='start'||op==='invite')room.people.push({id:peer,name:people.find(p=>p.id===peer).display_name,state:'ringing'});
  else if(op==='accept'){
   for(const p of room.people.filter(p=>p.state==='joined')){
    const [a,b]=[p.id,id].sort();room.links.push({id:a+b,a,b,ia:[],ib:[],key:require('crypto').randomBytes(32).toString('base64')})
   }
   person.state='joined'
  }else if(op==='leave'){
   room.people=room.people.filter(x=>x.id!==id);room.links=room.links.filter(x=>x.a!==id&&x.b!==id);
   if(room.people.length<2)room.people=[]
  }else{
   const l=room.links.find(l=>[l.a,l.b].includes(id)&&[l.a,l.b].includes(peer));
   if(!l)return null;
   if(op==='ice')l[l.a===id?'ia':'ib'].push(...packet);
   else if(op==='relay')l.via=true;else l[op]=packet.sdp
  }
  room.rev++;
  if(!room.dropEvents)setTimeout(()=>Object.values(sessions).forEach(p=>p.evaluate(()=>window.calls?.receive()).catch(()=>{})),55);return snapshot(id)
 }
 function shot(key,page){return page.screenshot({path:'screenshots/'+key+'.jpg',type:'jpeg',quality:81}).then(img=>{
  for(let i=0;i<img.length;i+=2400)console.log('NEXSHOT-'+key+' '+img.subarray(i,i+2400).toString('base64'))
 })}
 for(const id of live?['a','b']:['a','b','c','d']){
  const p=sessions[id]=await b.newPage({viewport:{width:393,height:840}});
  if(live)p.on('requestfailed',r=>console.log('Network status',r.failure()?.errorText));
  p.on('pageerror',err=>{errors.push(err.name);console.log('Page error',err.name,err.message.slice(0,84))});
  if(process.env.LOCAL){
   p.on('console',m=>{if(m.text().startsWith('StatusQA'))console.log(id,m.text().slice(0,155))});
   await p.addInitScript(()=>new MutationObserver(entries=>{for(const r of entries)if(r.target.matches?.('.call-line small,#float-hint'))console.log('StatusQA',r.target.textContent)}).observe(document,{subtree:true,childList:true}))
  }
  await p.exposeFunction('consentQA',async x=>{
   if(x.action==='stop')room.consent=false;
   if(['video','record'].includes(x.action))room.consent={request:'sample',participants:room.people.map(v=>v.id),approvals:[id],mode:x.action,host:id,expires:new Date(Date.now()+60000).toISOString()};
   if(x.action==='yes'&&room.consent&&!room.consent.approvals.includes(id))room.consent.approvals.push(id);
   return room.consent||false
  });
  await p.exposeFunction('exchange',req=>({data:rpc(id,req)}));
  await p.exposeFunction('broadcast',async(topic,msg)=>{
   for(const [name,target] of Object.entries(sessions))if(name!==id)await target.evaluate(({topic,msg})=>window.events?.[topic]?.(msg),{topic,msg}).catch(()=>{});
   return 'ok'
  });
  await p.goto('http://127.0.0.1:'+srv.address().port+'/');
  await p.evaluate(async ({id,people,fixture,force})=>{
   // Measure decoded speech separately at each active relay input, before mixing.
   const connect=AudioNode.prototype.connect;
   window.inboundSamples=new Map();
   AudioNode.prototype.connect=function(destination,...args){
    if(this instanceof AudioBufferSourceNode&&this.buffer?.sampleRate===16000&&destination instanceof GainNode&&
       this.buffer.getChannelData(0).some(sample=>Math.abs(sample)>.0001))inboundSamples.set(destination,performance.now());
    return connect.call(this,destination,...args)
   };
   const Native=window.RTCPeerConnection;window.connections=[];
   window.RTCPeerConnection=class extends Native{
    constructor(opts){if(window.forced)throw Error('UDP unavailable');super(opts);connections.push(this)}
   };
   window.forced=force;
   const {calls}=await import('./calls.js');window.calls=calls;window.events={};
   if(fixture){
    const {createClient}=await import('./vendor/supabase-js.js');
    const config=(await (await fetch('/messenger.js')).text());
    const client=createClient(config.match(/URL_BASE='([^']+)'/)[1],config.match(/KEY='([^']+)'/)[1],{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const {error}=await client.auth.setSession(fixture.me);if(error)throw Error('fixture login '+error.name+' '+error.status);
    await client.realtime.setAuth(fixture.me.access_token);
    client.channel('nex-qa-'+fixture.me.user.id).on('postgres_changes',{event:'*',schema:'public',table:'nex_call_events',filter:'actor=eq.'+fixture.me.user.id},()=>calls.receive()).subscribe();
    calls.start(client,fixture.me.user.id,async()=>people[0]);window.target=fixture.other
   }else{
    const client={rpc:async(op,p)=>{
     if(op==='nex_services')return {data:await window.consentQA(p.x)};
     const response=await exchange(p);
     if(window.lost===p.op){window.lost=null;window.recoveries++;return {error:{message:'Failed to fetch',code:''}}}
     return response
    },channel(topic){return {on(k,opt,fn){events[topic]=fn;return this},subscribe(fn){fn('SUBSCRIBED')},send:msg=>broadcast(topic,msg),topic}},removeChannel:async c=>{delete events[c.topic]}};
    calls.start(client,id,async key=>people.find(p=>p.id===key),()=>people);window.target=people[1]
   }
  },{id,people,fixture:live?{me:live[id==='a'?0:1],other:{...people[1],id:live[id==='a'?1:0].user.id}}:null,force:!!live||!!process.env.RELAY});
 }
 const {a,b:other,c,d}=sessions;
 const stats=async(p,count,video,via=false)=>{
  try{
   const limit=Date.now()+(live?55000:19000);
   while(Date.now()<limit){
   const ok=await p.evaluate(async ({count,video,via})=>{
    if(!document.querySelector('.in-call')||document.querySelectorAll('.call-tile[data-live="true"]').length!==count)return false;
    const elements=Array.from(document.querySelectorAll('.far'));
    if(elements.length!==(via?1:count)||!elements.every(el=>!el.paused&&(el.currentTime>.28||(!video&&el.readyState>=2))&&el.srcObject?.getAudioTracks()[0]?.readyState==='live'))return false;
    if(via)return !video||document.querySelectorAll('.call-tile canvas:not([hidden])').length===count;
    let ok=0;
    for(const conn of connections){
     if(conn.connectionState!=='connected')continue;
     const inbound=Array.from((await conn.getStats()).values()).filter(x=>x.type==='inbound-rtp'&&x.bytesReceived>0);
     if(inbound.some(x=>x.kind==='audio')&&(!video||inbound.some(x=>x.kind==='video'&&x.framesDecoded>0)))ok++
    }
    return ok===count
   },{count,video,via});
   if(ok===true)return;await p.waitForTimeout(140)
   }
   throw Error('media verification failed');
  }catch(err){
   console.log('Media state',await p.evaluate(()=>[document.querySelector('.call-line small')?.textContent,document.querySelector('#float-hint')?.textContent,...[...document.querySelectorAll('.far')].map(e=>[e.currentTime,e.paused,e.readyState,e.srcObject?.getAudioTracks()[0]?.readyState]),connections.map(c=>c.connectionState)]));throw err
  }
 };
 const accept=async p=>{await p.waitForSelector('.answer-call',{timeout:live?42000:14000});await p.click('.answer-call')};
 for(const [video,via] of live?[[true,true]]:process.env.RELAY?[[true,true],[false,true]]:[[true,false],[false,false],[true,true],[false,true]]){
  await Promise.all(Object.values(sessions).map(p=>p.evaluate(force=>window.forced=force,via)));
  const mockOutput=!live&&video&&via;
  if(!live&&!video){
   await a.evaluate(()=>{
    Object.defineProperty(navigator.mediaDevices,'enumerateDevices',{configurable:true,value:async()=>[
      {deviceId:'rec',kind:'audiooutput',label:'Разговорный динамик'},{deviceId:'sp',kind:'audiooutput',label:'Динамик'}]});
    Object.defineProperty(HTMLMediaElement.prototype,'setSinkId',{configurable:true,value:async function(id){this.dataset.testSink=id}})
   })
  }
  await other.evaluate(()=>localStorage.setItem('nex.notifications.v1',JSON.stringify({sound:false})));
  if(mockOutput)await a.evaluate(()=>{
   window.noBT=false;
   Object.defineProperty(navigator.mediaDevices,'enumerateDevices',{configurable:true,value:async()=>[
    {deviceId:'usb',kind:'audiooutput',label:'USB Headset'},{deviceId:'mic',kind:'audioinput',label:'Bluetooth'},
    {deviceId:'sp',kind:'audiooutput',label:'Встроенный динамик'},
    ...window.noBT?[]:[{deviceId:'ear',kind:'audiooutput',label:'AirPods Pro'}]]});
   Object.defineProperty(HTMLMediaElement.prototype,'setSinkId',{configurable:true,value:async function(id){this.dataset.testSink=id}})
  });
  if(mockOutput){
   await Promise.all([a,other].map((p,i)=>p.evaluate(op=>{window.lost=op;window.recoveries=0},i?'accept':'start')))
  }
  await a.evaluate(()=>calls.choose(target));
  if(video&&!via){await a.waitForTimeout(360);await shot('dial',a)}
  await a.click(video?'[data-video]':'[data-audio]');
  await other.waitForSelector('.answer-call',{timeout:live?42000:14000});
  await other.waitForFunction(()=>document.querySelector('.in-call audio')?.currentTime>0,null,{timeout:3500});
  if(!live&&!video)assert.equal(await a.locator('audio[data-test-sink=rec]').count(),1);
  const started=Date.now();
  await accept(other);
  await Promise.all([a,other].map(p=>stats(p,1,video,via)));
  if(!live&&video){
   await a.locator('[data-fold]').click();await a.waitForSelector('.nx-folded[open]');
   assert.equal(await a.locator('.in-call').evaluate(el=>el.matches(':modal')),false);
   await a.locator('[data-fold]').click();await a.waitForSelector('dialog.in-call:modal');
   await a.locator('[data-options]').click();
   await a.locator('.nx-call-options input[type=range]').first().fill('73');
   await a.locator('[data-options]').click();
   console.log('Call minimization and participant level controls passed');
  }
  console.log('Both sides playing after answer in ms',Date.now()-started,'video',video,'relay',via);
  if(mockOutput){
   for(const p of [a,other])assert.equal(await p.evaluate(()=>window.recoveries),1);
   console.log('Both start and accept responses lost, same room recovered without a second call');
   await a.click('.video-call');
   await other.waitForSelector('.call-tile canvas[hidden]',{state:'attached',timeout:3300});
   await a.evaluate(()=>{
    const real=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    window.origGum=real;
    navigator.mediaDevices.getUserMedia=constraints=>real({...constraints,video:true})
   });
   await a.click('.swap-call');await a.waitForSelector('.swap-call:enabled',{timeout:3500});
   assert.equal(await a.locator('.near').evaluate(el=>el.srcObject.getVideoTracks()[0].enabled),false);
   await a.click('.video-call');
   await a.evaluate(()=>{navigator.mediaDevices.getUserMedia=window.origGum;delete window.origGum});
   await Promise.all([a,other].map(p=>stats(p,1,true,true)));
   console.log('Camera stays muted across camera switch and resumes with two-way video passed');
   await a.waitForSelector('.far[data-test-sink=sp]',{state:'attached'});
   await a.click('.output-call');
   await a.waitForSelector('.routes button');
   const outputs=await a.locator('.routes button span').allInnerTexts();
   assert(outputs.includes('Громкая связь')&&outputs.includes('AirPods Pro')&&!outputs.includes('Системный выход'));
   await a.waitForTimeout(300);await shot('audioRoute',a);
   await a.locator('.routes button:has-text("AirPods Pro")').click();
   await a.waitForSelector('.far[data-test-sink=ear]',{state:'attached'});
   console.log('Automatic video speaker, output filtering and Bluetooth switch passed (simulated sinks)')
  }
  {
   for(const p of [a,other]){
    console.log("checking",p===a,await p.locator(".far").count());
    const peak=await p.evaluate(async()=>{
     const ctx=new AudioContext(),node=ctx.createMediaStreamSource(document.querySelector('.far').srcObject),ana=ctx.createAnalyser();
     await ctx.resume();node.connect(ana);const data=new Float32Array(2048);let peak=0;
     for(let i=0;i<32;i++){await new Promise(r=>setTimeout(r,62));ana.getFloatTimeDomainData(data);peak=Math.max(peak,...data.map(Math.abs))}
     node.disconnect();await ctx.close();return peak
    });
    assert(peak>.0001,'No incoming audio, relay='+via)
   }
  }
  await a.click('.mute-call');assert(await a.locator('.mute-call.off').count());await a.click('.mute-call');
  await a.click('.output-call');await a.waitForSelector('.call-sheet .routes');await a.click('.call-sheet header button');
  if(!live&&video){
   await a.click('.add-call');await a.waitForSelector('.call-sheet .routes button');
   if(!via)await shot('invite',a);
   await a.locator('.call-sheet .routes button').first().click();await accept(c);
   await Promise.all([a,other,c].map(p=>stats(p,2,video,via)));
   await a.click('.add-call');await a.waitForSelector('.call-sheet .routes button');
   await a.click('.call-sheet .routes button');await accept(d);
   await Promise.all([a,other,c,d].map(p=>stats(p,3,video,via)));
   assert(await a.locator('.add-call').isDisabled());
   if(via){
    await Promise.all([a,other,c,d].map(async p=>{
     await p.evaluate(()=>inboundSamples.clear());
     try{
      await p.waitForFunction(()=>inboundSamples.size===3,null,{timeout:8500});
     }catch(err){
      console.log('Relay input counts and local track states',await Promise.all([a,other,c,d].map(tab=>tab.evaluate(()=>({
       inputs:inboundSamples.size,mic:document.querySelector('.near')?.srcObject?.getAudioTracks().map(t=>[t.readyState,t.muted,t.enabled]),sources:[...inboundSamples.keys()].map(n=>n.context.state)
      })))));
      throw err
     }
    }));
    console.log('All 12 inbound relay audio paths have non-silent samples, one output per listener passed')
   }
   if(mockOutput){
    assert.equal(await a.locator('.relay-mix[data-test-sink=ear]').count(),1);
    await a.evaluate(()=>{window.noBT=true;navigator.mediaDevices.dispatchEvent(new Event('devicechange'))});
    await a.waitForFunction(()=>document.querySelectorAll('.relay-mix[data-test-sink=sp]').length===1);
    console.log('New peers follow audio route, unplug returns to speaker passed')
   }
   await d.click('.end-call');await Promise.all([a,other,c].map(p=>stats(p,2,video,via)));
   console.log('Four participants and three incoming streams per person passed',via);
   await c.click('.end-call');await Promise.all([a,other].map(p=>stats(p,1,video,via)));console.log('Third participant joins, plays and leaves, call remains live',via)
  }
  if(!live&&!video&&!via){
   for(const p of [a,other])await p.evaluate(()=>window.confirm=()=>true);
   await a.click('[data-options]');await a.click('button:has-text("Предложить видео")');
   await other.waitForSelector('[data-accept]',{timeout:6000});
   assert.equal(await a.locator('.near').evaluate(v=>v.srcObject?.getVideoTracks().length||0),0);
   await other.click('[data-accept]');
   await Promise.all([a,other].map(p=>stats(p,1,true,false)));
   console.log('Audio upgraded to two-way video only after both confirm');
  }
  if(!live&&video&&!via){
   for(const p of [a,other])await p.evaluate(()=>window.confirm=()=>true);
   await a.click('[data-options]');await a.click('button:has-text("Запросить запись")');
   await other.waitForSelector('[data-accept]',{timeout:6000});
   assert.equal(await a.locator('.nx-rec').count(),0);
   await other.click('[data-accept]');await a.waitForSelector('.nx-rec',{timeout:5000});
   await a.waitForTimeout(1200);
   const download=a.waitForEvent('download',{timeout:10000});
   await other.click('[data-stop]');const file=await download;
   assert((await file.suggestedFilename()).startsWith('NEX-'));
   console.log('Consent requested before recording, remote stop and local download passed')
  }
  await a.click('.end-call');await other.waitForSelector('.in-call',{state:'detached',timeout:live?24500:6500});console.log('Two-way media passed, video',video,'via relay',via)
 }
 if(!live){
  // The browser offers WebRTC, but the network silently drops the connection.
  for(const p of [a,other])await p.evaluate(()=>{
   window.RTCPeerConnection=class{
    close(){}
    addTrack(){}
    createOffer(){return new Promise(()=>{})}
   }
  });
  await a.evaluate(()=>calls.dial(target,false));
  await other.waitForSelector('.answer-call');room.dropEvents=true;
  const t=Date.now();await accept(other);
  await Promise.all([a,other].map(p=>stats(p,1,false,true)));
  const elapsed=Date.now()-t;
  console.log('Silent direct connection and missed signaling events recovered over relay in ms',elapsed);
  assert(elapsed<9000);
  room.dropEvents=false;await other.click('.end-call');
  await a.waitForSelector('.in-call',{state:'detached',timeout:6500})
 }
 assert.deepEqual(errors,[]);await b.close();srv.close();
})().catch(err=>{console.error(err.message?.slice(0,190),err.stack?.split('\n').slice(-2));process.exit(1)});

