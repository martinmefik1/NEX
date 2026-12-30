// Low-bandwidth backup when ICE cannot deliver media. Only joined peers have a
// channel and key for this edge. Never upload a recording or persist packets.
const from64=value=>Uint8Array.from(atob(value),v=>v.charCodeAt(0));
const to64=bytes=>{
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)
};
const gain=Math.log(256);
function pack(sample){
 return 128+Math.round(Math.sign(sample)*127*Math.log1p(255*Math.min(Math.abs(sample),1))/gain)
}
const table=Float32Array.from({length:256},(_,i)=>Math.sign(i-128)*Math.expm1(Math.abs(i-128)*gain/127)/255);
const modules=new WeakMap();
export async function prepareRelay(ctx){
 if(!ctx?.audioWorklet)throw Error('audio worklet unavailable');
 if(!modules.has(ctx)){
  const promise=ctx.audioWorklet.addModule(new URL('./pcm.js?v=180',import.meta.url));
  modules.set(ctx,promise);promise.catch(()=>modules.delete(ctx))
 }
 return modules.get(ctx)
}
export async function makeSource(stream,ctx){
 if(!ctx)throw Error('audio unavailable');
 if(ctx.state!=='running')ctx.resume().catch(()=>{});
 const source=ctx.createMediaStreamSource(stream),sink=ctx.createGain();sink.gain.value=0;sink.connect(ctx.destination);
 let proc,closed=false,frame=0,drawing=false;
 const buffer=new Uint8Array(16000);
 function put(samples,step=1){
  for(let i=0;i<samples.length;i+=step)buffer[frame++%buffer.length]=pack(samples[Math.floor(i)])
 }
 try{
  await Promise.race([prepareRelay(ctx),new Promise((_,fail)=>setTimeout(fail,900))]);
  proc=new AudioWorkletNode(ctx,'nex-mic');proc.port.onmessage=e=>put(e.data)
 }catch{
  proc=ctx.createScriptProcessor(2048,1,1);
  proc.onaudioprocess=e=>put(e.inputBuffer.getChannelData(0),ctx.sampleRate/16000)
 }
 source.connect(proc);proc.connect(sink);
 let v,canvas,cameraRevision=0,stale=0,last=new Uint8Array(),size=480,quality=.64;
 function setVideo(){
  v=document.createElement('video');v.muted=v.playsInline=v.autoplay=true;v.srcObject=stream;v.play().catch(()=>{});
  canvas=document.createElement('canvas')
 }
 if(stream.getVideoTracks().length)setVideo();
 function snapshot(){
  if(!v||!stream.getVideoTracks()[0]?.enabled||v.readyState<2||!v.videoWidth){last=new Uint8Array();return last}
  if(drawing||performance.now()-stale<95)return last;
  stale=performance.now();drawing=true;const revision=cameraRevision;
  const scale=Math.min(1,size/Math.max(v.videoWidth,v.videoHeight));
  canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale);
  canvas.getContext('2d',{alpha:false}).drawImage(v,0,0,canvas.width,canvas.height);
  canvas.toBlob(async blob=>{
   try{
    if(!blob||closed)return;
    if(blob.size>=42000){
     size=Math.max(192,Math.floor(size*.8));quality=Math.max(.4,quality-.07);return
    }
    if(blob.size<22500){size=Math.min(480,size+8);quality=Math.min(.64,quality+.015)}
    const bytes=await blob.arrayBuffer();
    if(!closed&&revision===cameraRevision&&stream.getVideoTracks()[0]?.enabled)last=new Uint8Array(bytes)
   }finally{drawing=false}
  },'image/jpeg',quality);
  return last
 }
 return {
  resetCamera(){
   if(!v&&!closed&&stream.getVideoTracks().length)setVideo();if(closed||!v)return;
   cameraRevision++;last=new Uint8Array();
   v.pause();v.srcObject=null;
   if(stream.getVideoTracks()[0]?.enabled){v.srcObject=stream;v.play().catch(()=>{})}
  },
  read(pos){
   const start=Math.max(pos??frame-1920,frame-7000,0),audio=new Uint8Array(frame-start);
   for(let i=0;i<audio.length;i++)audio[i]=buffer[(start+i)%buffer.length];
   if(!stream.getAudioTracks()[0]?.enabled)audio.fill(128);
   return {audio,frame,picture:snapshot()}
  },
  close(){
   closed=true;source.disconnect();proc.disconnect();sink.disconnect();
   if(proc.port)proc.port.close();else proc.onaudioprocess=null;
   if(v){v.pause();v.srcObject=null}
  }
 }
}
export async function streamRelay({client,edge,local,ctx,screen,mix,notify,fail,interval,own}){
 const key=await crypto.subtle.importKey('raw',from64(edge.key),'AES-GCM',false,['encrypt','decrypt']);
 const channel=client.channel('nex-call-'+edge.id,{config:{private:true,broadcast:{self:false,ack:false}}});
 const output=ctx.createGain(),voices=new Set();
 let next=0,stopped=false,seq=0,prev=-1,last=0,pos,timer,ready=false,sending=false,painting=false,displayRevision=0;
 output.connect(mix);
 const draw=async bytes=>{
  if(!bytes.length){displayRevision++;screen.hidden=true;return}
  if(painting)return;
  painting=true;const revision=displayRevision;
  try{
   const blob=new Blob([bytes],{type:'image/jpeg'});
   let img;
   if(typeof createImageBitmap==='function')img=await createImageBitmap(blob);
   else{img=new Image();img.src=URL.createObjectURL(blob);try{await img.decode()}finally{URL.revokeObjectURL(img.src)}}
   if(!stopped&&revision===displayRevision){if(screen.width!==img.width||screen.height!==img.height){screen.width=img.width;screen.height=img.height}screen.getContext('2d').drawImage(img,0,0);screen.hidden=false}
   img.close?.()
  }catch{}finally{painting=false}
 };
 function play(samples){
  if(!samples.length)return;
  const b=ctx.createBuffer(1,samples.length,16000),out=b.getChannelData(0);
  for(let i=0;i<samples.length;i++)out[i]=table[samples[i]];
  const voice=ctx.createBufferSource();voice.buffer=b;voice.connect(output);
  if(next<ctx.currentTime)next=ctx.currentTime+Math.min(.33,interval()/1000+.025);
  if(next>ctx.currentTime+.85){voice.disconnect();return}
  voices.add(voice);voice.onended=()=>{voices.delete(voice);voice.disconnect()};
  voice.start(next);next+=b.duration
 }
 channel.on('broadcast',{event:'media'},async({payload})=>{
  if(stopped||typeof payload?.frame!=='string'||payload.frame.length>71000)return;
  try{
   const bytes=from64(payload.frame),iv=bytes.slice(0,12);
   const clear=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes.slice(12)));
   if(stopped||clear.byteLength<7)return;
   const view=new DataView(clear.buffer),index=view.getUint32(0),n=view.getUint16(4);
   if(index<=prev||clear[6]===(own?1:0)||n>7000||n+7>clear.length)return;
   prev=index;last=Date.now();play(clear.subarray(7,7+n));draw(clear.subarray(7+n));notify()
  }catch{}
 });
 async function send(){
  if(stopped||sending||!ready||client.realtime?.conn?.bufferedAmount>100000)return;
  sending=true;
  try{
   const {frame,audio,picture}=local.read(pos);pos=frame;
   const clear=new Uint8Array(7+audio.length+picture.length),view=new DataView(clear.buffer);
   view.setUint32(0,seq++);view.setUint16(4,audio.length);clear[6]=own?1:0;
   clear.set(audio,7);clear.set(picture,7+audio.length);
   const iv=crypto.getRandomValues(new Uint8Array(12)),data=new Uint8Array(clear.length+28);
   data.set(iv);data.set(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,clear)),12);
   if(!stopped&&ready)await channel.send({type:'broadcast',event:'media',payload:{frame:to64(data)}})
  }catch{}finally{sending=false}
 }
 channel.subscribe(status=>{
  if(stopped)return;
  ready=status==='SUBSCRIBED';
  if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')fail()
 });
 function step(){
  if(stopped)return;
  if(last&&Date.now()-last>6000){last=0;fail()}
  send();timer=setTimeout(step,interval())
 }
 step();
 return ()=>{
  stopped=true;clearTimeout(timer);client.removeChannel(channel).catch(()=>{});
  for(const s of voices){s.stop();s.disconnect()}
  output.disconnect()
 }
}
