import {meeting} from './meeting.js?v=180';
import {popup,line} from './pulse.js?v=180';
import {hint} from './capture.js?v=180';
import {unlockSound,endCallAudio} from './extras.js?v=180';
import {flow} from './flow.js?v=180';
const phone='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="M5 3h3l2 5-2.6 2A16 16 0 0 0 14 16.6l2-2.6 5 2v3c0 1-1 2-2 2C10 20 4 14 3 5c0-1 1-2 2-2Z"/></svg>';
const cam='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.85"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></svg>';
const mic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.85"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4"/></svg>';
const flip='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><path d="M3 9a9 9 0 0 1 16-3l1 2m0-5v5h-5m6 7a9 9 0 0 1-16 3l-1-2m0 5v-5h5"/></svg>';
import {makeSource,streamRelay,prepareRelay} from './relay.js?v=180';
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="'+d+'"/></svg>';
const output=svg('M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 4q7 8 0 16');
const people=svg('M15 20a7 7 0 0 0-14 0 M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M15 10h8m-4-4v8');
const xicon=svg('M6 6l12 12M6 18 18 6');
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';');
const stop=stream=>stream?.getTracks().forEach(t=>t.stop());
let db,uid,lookup,contacts,device,active,tick,checkAt=0,polling=false,pending=false,subscribed=false;
const reasons={declined:'Вызов отклонён',missed:'Нет ответа',answered:'Вызов принят на другом устройстве',ended:'Звонок завершён'};
const avatar=p=>/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p?.avatar_url)?'<img alt="" src="'+p.avatar_url+'">':esc((p?.display_name||p?.name||'N').slice(0,1).toUpperCase());
const rpc=async(op,room=null,other=null,packet={},known=-1)=>{
 const {data,error}=await db.rpc('nex_rtc',{op,rid:room,device_id:device,other_id:other,packet,known});
 if(error)throw error;
 return data
};
// The other phone may already be ringing when the response is lost.
// Read the same room on the recovered route, without replaying start/accept.
async function enterRoom(s){
 try{
  return await rpc(s.incoming?'accept':'start',s.id,s.incoming?null:s.other,{video:s.video})
 }catch(err){
  if(err.code||s!==active)throw err;
  const row=await rpc('read',s.id);
  if(!row||row.ring||row.room!==s.id||!row.people?.some(p=>p.id===uid&&p.state==='joined'))throw err;
  return row
 }
}
function errorText(e){
 const text=String(e?.message||'');
 if(text.includes('call unavailable'))return 'Звонок недоступен';
 if(text.includes('busy'))return 'Собеседник занят';
 if(text.includes('already active'))return 'Другой вызов ещё активен. Дождитесь его завершения.';
 if(text.includes('room full'))return 'В звонке уже четыре человека';
 if(text.includes('already invited'))return 'Этот контакт уже приглашён';
 if(text.includes('rate limit'))return 'Подождите минуту и попробуйте снова';
 if(e?.name==='NotAllowedError')return 'Для звонка разрешите доступ к микрофону и камере';
 if(e?.name==='NotReadableError')return 'Камера или микрофон заняты';
 return 'Ошибка связи. Проверьте подключение и повторите звонок.'
}
// A media element lets ringback follow the same output as the conversation.
// Use a short telephone signal with a quiet interval and a click-free envelope.
let ringFor=()=>0;
function callSignal(inbound,volume,tone=0){
 const [low,high,period]=[[665,836,.5],[524,660,.33],[820,1040,.25],[390,496,.75]][tone]||[665,836,.5];
 const rate=16000,samples=rate*(inbound?3:4),bytes=new ArrayBuffer(44+samples*2);
 const view=new DataView(bytes);
 const tag=(i,str)=>[...str].forEach((ch,n)=>view.setUint8(i+n,ch.charCodeAt(0)));
 const int=(i,x)=>view.setUint32(i,x,true);
 tag(0,'RIFF');int(4,bytes.byteLength-8);tag(8,'WAVEfmt ');int(16,16);
 view.setUint16(20,1,true);view.setUint16(22,1,true);int(24,rate);int(28,rate*2);
 view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');int(40,samples*2);
 const amp=(inbound?6700:3300)*Math.min(1,Math.max(0,volume/100));
 for(let i=0;i<rate;i++){
  const t=i/rate,x=inbound?t%period:t,len=inbound?period*.7:.86;
  const env=Math.max(0,Math.min(1,x/.022,(len-x)/.065));
  const wave=Math.sin(2*Math.PI*(inbound?low:425)*t)+.64*Math.sin(2*Math.PI*(inbound?high:449)*t);
  view.setInt16(44+2*i,amp*env*wave,true)
 }
 return new Blob([bytes],{type:'audio/wav'})
}
let sample=null;
function stopPreview(){
 if(!sample)return;
 const player=sample;sample=null;player.pause();URL.revokeObjectURL(player.src)
}
function previewRingtone(tone=0){
 if(active)return;
 stopPreview();
 if(!flow.ringtone||!flow.ringVolume){hint('Включите рингтон и увеличьте громкость звонка');return}
 const player=sample=new Audio(URL.createObjectURL(callSignal(true,flow.ringVolume,tone)));
 player.onended=()=>{if(player===sample)stopPreview()};
 player.play().catch(()=>{if(player===sample){stopPreview();hint('Браузер заблокировал звук. Проверьте разрешение на воспроизведение.')}})
}
function silence(s){
 if(s.vibrating)try{navigator.vibrate?.(0)}catch{}
 s.vibrating=false;clearInterval(s.bell);s.bell=0;
 if(s.ringer){
  const player=s.ringer;s.ringer=null;
  player.pause();URL.revokeObjectURL(player.src);player.removeAttribute('src');player.remove()
 }
 if(s.fallback){try{s.fallback.stop()}catch{}s.fallback.disconnect();s.fallback=null}
 if(s.$('.hear'))s.$('.hear').hidden=true
}
function ring(s,inbound){
 silence(s);
 if(inbound&&flow.ringVibrate&&navigator.vibrate){
  const buzz=()=>{try{s.vibrating=navigator.vibrate([240,110,240])}catch{}};
  buzz();s.bell=setInterval(buzz,3000)
 }
 if(!flow.ringtone||!flow.ringVolume)return;
 const blob=callSignal(inbound,flow.ringVolume,ringFor(s.other)),player=s.ringer=new Audio(URL.createObjectURL(blob));
 player.loop=true;player.hidden=true;s.$('.call-area').append(player);
 const start=async()=>{
  if(s!==active||player!==s.ringer||s.fallback)return;
  const ctx=unlockSound();
  try{
   if(!inbound&&s.sink&&canRoute()&&player.sinkId!==s.sink)await player.setSinkId(s.sink);
   if(player!==s.ringer)return;
   await player.play()
  }catch{
   if(player!==s.ringer)return;
   // Never play a private dial tone on a different output after a routing error.
   if(ctx?.state==='running'&&!s.sink){
    try{
     const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());
     if(s.ringer!==player||s.fallback||!player.paused)return;
     const source=s.fallback=ctx.createBufferSource();
     source.buffer=buffer;source.loop=true;source.connect(ctx.destination);source.start();return
    }catch{}
   }
   if(s.ringer===player)s.$('.hear').hidden=false
  }
 };
 s.retryTone=start;start()
}
// One output for relay audio avoids exhausting playback slots in group calls.
// Each peer retains an independent input and a separate video surface.
function relayOutput(s,e){
 e.player.pause();e.player.srcObject=null;e.player.remove();
 if(!s.mix){
  const bus=s.ctx.createMediaStreamDestination(),input=s.ctx.createDynamicsCompressor();
  input.threshold.value=-10;input.knee.value=8;input.ratio.value=5;input.connect(bus);
  const player=document.createElement('audio');
  player.className='far relay-mix';player.autoplay=true;
  s.$('.call-area').append(player);
  routeNewPlayer(s,player);player.srcObject=bus.stream;
  s.mix={player,input,users:0,close(){
   player.pause();player.srcObject=null;player.remove();
   stop(bus.stream);input.disconnect();bus.disconnect();s.mix=null
  }}
 }
 e.mix=s.mix;e.mix.users++;e.player=e.mix.player;
 e.gain=s.ctx.createGain();e.gain.gain.value=e.volume??1;e.gain.connect(e.mix.input);return e.gain
}
function free(edge){
 edge.gain?.disconnect();edge.dead=true;edge.pc?.close();edge.relay?.();clearTimeout(edge.batching);
 if(edge.mix){if(--edge.mix.users===0)edge.mix.close()}
 else{edge.player.pause();edge.player.srcObject=null}
 edge.tile.remove()
}
function leave(s,message,report=true){
 if(!s||s!==active)return;
 s.features?.close();active=null;silence(s);
 if(s.priorAudioType)try{navigator.audioSession.type=s.priorAudioType}catch{}
 clearInterval(s.clock);clearTimeout(s.noteTimer);
 if(report&&(s.sent||s.entering))rpc('leave',s.id).catch(()=>{});
 s.warm?.close();
 if(s.deviceChange)navigator.mediaDevices?.removeEventListener?.('devicechange',s.deviceChange);
 s.edges.forEach(free);s.source?.then(src=>src.close()).catch(()=>{});
 stop(s.stream);endCallAudio();s.modal.close();s.modal.remove();
 window.dispatchEvent(new Event('nex:call-ended'));
 if(message)hint(message);checkAt=Date.now()+1300
}
function panel(p,video,incoming,id){
 window.dispatchEvent(new Event('nex:call-start'));
 stopPreview();
 // Avoid mixing a voice message, story or clip with the call.
 for(const media of document.querySelectorAll('.wave-player audio,.video-round,.media-preview video,#story-video')){
  if(media.classList.contains('video-round'))media.ref?.reset();
  media.pause()
 }
 const pause=document.querySelector('.story-view .story-pause:not([aria-pressed=true])');
 pause?.click();
 const modal=popup('Звонок','<div class="call-area"><div class="participants"></div><video playsinline muted autoplay class="near" hidden></video><div class="call-line"><span></span><strong></strong><small></small></div><div class="call-msg" role="status" hidden></div><button class="hear" hidden>Включить звук</button><div class="call-controls"></div><section class="call-sheet" hidden></section></div>');
 modal.classList.add('in-call');modal.setAttribute('aria-label','Звонок');
 const $=q=>modal.querySelector(q);
 const s=active={id,video,modal,$,incoming,phase:incoming?'incoming':'preparing',sent:incoming,edges:new Map(),members:[],rev:-1,front:true,deadline:Date.now()+52000,other:p.id,sink:'',route:'',routeSeq:0,lastSeen:Date.now()};
 s.name=person=>{$('.call-line strong').textContent=person.display_name||person.name;$('.call-line span').innerHTML=avatar(person)};
 s.name(p);
 s.message=t=>{const el=$('.call-msg');el.textContent=t;el.hidden=false;clearTimeout(s.noteTimer);s.noteTimer=setTimeout(()=>el.hidden=true,3700)};
 s.control=(key,label,icon,fn)=>{
  const b=document.createElement('button');b.className=key;b.type='button';b.innerHTML='<i>'+icon+'</i><span>'+label+'</span>';b.onclick=fn;$('.call-controls').append(b);return b
 };
 const end=()=>leave(s,'Звонок завершён');
 s.hang=()=>s.control('end-call',s.phase==='incoming'?'Отклонить':s.phase==='connected'?'Завершить':'Отмена',phone,end);
 modal.oncancel=e=>{e.preventDefault();if(!$('.call-sheet').hidden)$('.call-sheet').hidden=true;else end()};
 modal.addEventListener('close',()=>{if(s.switching)s.switching--;else if(s===active)end()});modal.addEventListener('keydown',e=>e.stopPropagation());
 s.hang();
 $('.hear').onclick=()=>{unlockSound();$('.hear').hidden=true;if(s.ringer)s.retryTone();s.edges.forEach(e=>play(s,e))};
 if(incoming){s.control('answer-call','Ответить',video?cam:phone,()=>join(s));ring(s,true)}
 s.clock=setInterval(()=>watch(s),500);watch(s);return s
}
function play(s,e){
 if(e.dead||active!==s||!e.player.srcObject)return;
 if(e.player.routing){e.player.routing.then(()=>play(s,e));return}
 e.player.play().catch(()=>{if(!e.dead&&s===active&&e.player.paused)s.$('.hear').hidden=false})
}
function sheet(s,title,html){
 const el=s.$('.call-sheet');el.hidden=false;
 el.innerHTML='<header><b>'+title+'</b><button aria-label="Закрыть">'+xicon+'</button></header>'+html;
 el.querySelector('button').onclick=()=>el.hidden=true;return el
}
const bluetooth=svg('M6 7l12 10-6 5V2l6 5L6 17');
const isBT=d=>/bluetooth|\bbt\b|airpods|beats\b|buds\b|hands[- ]?free|блюту[зс]|a2dp|wireless stereo/i.test(d.label);
const isReceiver=d=>!isBT(d)&&/ear[ -]?piece|receiver|handset|разговорн|при[её]мник|телефонная трубка/i.test(d.label);
const isSpeaker=d=>!isReceiver(d)&&!isBT(d)&&!/earpiece|earphone|headphone|headset|usb|hdmi|head.set|receiver|разговорн|наушник|гарнитур/i.test(d.label)&&/speaker|динамик|громк|haut.parleur|altavoz|lautsprecher|vivavoce/i.test(d.label);
const outputDevices=async()=>{
 try{
  return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audiooutput'&&d.deviceId)
   .sort((a,b)=>Number(['default','communications'].includes(a.deviceId))-Number(['default','communications'].includes(b.deviceId)))
 }catch{return []}
};
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const systemHelp=ios?'На iPhone откройте Пункт управления и нажмите значок вывода звука. Выберите iPhone или Bluetooth-наушники.':'Выберите динамик или Bluetooth-устройство в настройках звука телефона или компьютера.';
const canRoute=()=>typeof HTMLMediaElement.prototype.setSinkId==='function';
function outputLabel(s){
 const b=s.$('.output-call');if(!b)return;
 const title={bt:'Bluetooth',speaker:'Динамик',receiver:'У уха',other:'Звук'}[s.route]||'Звук';
 b.querySelector('i').innerHTML=s.route==='bt'?bluetooth:s.route==='receiver'?phone:output;
 b.querySelector('span').textContent=title;
 b.ariaLabel='Вывод звука · '+title
}
const outputs=s=>[...new Set([s.ringer,...[...s.edges.values()].map(e=>e.player)].filter(Boolean))];
function routeNewPlayer(s,player){
 if(!s.sink||!canRoute())return;
 const seq=s.routeSeq;
 player.routing=player.setSinkId(s.sink).catch(()=>{
  if(player.isConnected&&s===active&&seq===s.routeSeq){
   setRoute(s,'','');s.message('Выход недоступен. Выберите устройство заново.')
  }
 }).finally(()=>{player.routing=null})
}
async function setRoute(s,id,route){
 if(active!==s||!canRoute())return false;
 const seq=++s.routeSeq,prev=s.sink;
 s.sink=id;
 try{
  const changes=await Promise.allSettled(outputs(s).map(player=>player.setSinkId(id)));
  if(changes.some(x=>x.status==='rejected'))throw Error('output unavailable');
  if(active!==s||seq!==s.routeSeq)return false;
  s.route=route;outputLabel(s);return true
 }catch{
  if(active===s&&seq===s.routeSeq){
   s.sink=prev;
   for(const player of outputs(s))player.setSinkId(prev).catch(()=>{})
  }
  return false
 }
}
const routeKind=d=>isBT(d)?'bt':isReceiver(d)?'receiver':isSpeaker(d)?'speaker':'other';
async function preferOutput(s){
 if(!canRoute()||s!==active)return;
 const seq=s.routeSeq,devices=await outputDevices();
 if(seq!==s.routeSeq||s!==active||!devices.length)return;
 if(s.manual&&devices.some(d=>d.deviceId===s.sink))return;
 s.manual=false;
 const preferred=s.video&&flow.videoSpeaker?devices.find(isSpeaker):devices.find(isReceiver)||devices.find(d=>d.deviceId==='communications'&&!isSpeaker(d)&&!isBT(d));
 if(preferred&&s.sink===preferred.deviceId)return;
 if(preferred||s.sink){
  const ok=await setRoute(s,preferred?.deviceId||'',preferred?routeKind(preferred):'');
  if(!ok&&s===active&&seq+1===s.routeSeq)s.message('Не удалось выбрать динамик. Откройте меню звука.')
 }
}
async function routes(s){
 const md=navigator.mediaDevices;
 const el=sheet(s,'Куда вывести звук','<div class="routes"></div><p></p>');
 const list=el.querySelector('.routes'),note=el.querySelector('p');
 const option=(icon,label,fn,selected=false)=>{
  const b=document.createElement('button');b.innerHTML=icon+'<span>'+esc(label)+'</span>'+(selected?'✓':'');
  b.setAttribute('aria-pressed',String(selected));b.onclick=fn;list.append(b)
 };
 const choose=async(id,label,route='')=>{
  if(await setRoute(s,id,route)){
   s.manual=true;s.message(label);if(list.isConnected)el.hidden=true
  }else note.textContent='Не удалось переключить звук. '+systemHelp
 };
 note.textContent=systemHelp;
 const devices=canRoute()?await outputDevices():[];
 if(active!==s||!list.isConnected)return;
 const receiver=devices.find(isReceiver),speaker=devices.find(isSpeaker);
 const add=(d,name,icon)=>option(icon,name,()=>choose(d.deviceId,name,routeKind(d)),s.sink===d.deviceId);
 if(receiver)add(receiver,'Разговорный динамик',phone);
 if(speaker)add(speaker,'Громкая связь',output);
 for(const d of devices){
  if(d===speaker||d===receiver||['default','communications'].includes(d.deviceId))continue;
  add(d,d.label||'Аудиоустройство',isBT(d)?bluetooth:output)
 }
 if(canRoute()&&md?.selectAudioOutput)option(output,'Выбрать устройство…',async()=>{
  try{
   const d=await md.selectAudioOutput();
   await choose(d.deviceId,d.label||'Выход выбран',routeKind(d))
  }catch(err){if(err.name!=='AbortError')note.textContent='Разрешите выбор аудиоустройства в браузере.'}
 });
 if(speaker&&devices.length>1)note.textContent='Выбор действует до конца звонка.';
 const media=[...s.edges.values()][0]?.player||s.ringer;
 if(media?.webkitShowPlaybackTargetPicker)option(output,'Открыть меню вывода звука',()=>{
  try{media.webkitShowPlaybackTargetPicker()}catch{s.message('Выберите выход звука в Пункте управления')}
 });
 if(!list.children.length)list.innerHTML='<div class="system-route">'+output+'Громкая связь и Bluetooth</div>'
}
async function invite(s){
 const el=sheet(s,'Добавить в звонок','<input type="search" placeholder="Имя или @ID" aria-label="Поиск контакта"><div class="routes"></div><p>До четырёх участников, включая вас.</p>');
 const input=el.querySelector('input'),list=el.querySelector('.routes');let seq=0,timer;
 const render=async()=>{
  const n=++seq,q=input.value.trim().toLowerCase().replace(/^@/,'');
  const results=new Map((contacts?.()||[]).map(p=>[p.id,p]));
  if(/^[a-z0-9_]{3,24}$/.test(q)){
   const r=await db.from('nex_profiles').select('id,display_name,username,avatar_url').eq('username',q).maybeSingle();
   if(r.data)results.set(r.data.id,r.data)
  }
  if(active!==s||seq!==n||el.hidden||!list.isConnected)return;
  list.replaceChildren();
  for(const p of results.values()){
   if(p.id===uid||s.members.some(x=>x.id===p.id)||!(p.display_name+' '+p.username).toLowerCase().includes(q))continue;
   const b=document.createElement('button');b.innerHTML='<i>'+avatar(p)+'</i><span>'+esc(p.display_name)+'</span>'+line('plus');
   b.onclick=async()=>{
    b.disabled=true;
    try{const data=await rpc('invite',s.id,p.id);if(s!==active)return;el.hidden=true;apply(s,data);s.message('Приглашение отправлено')}
    catch(e){b.disabled=false;el.querySelector('p').textContent=errorText(e)}
   };
   list.append(b)
  }
  if(!list.children.length)list.textContent='Введите @ID собеседника'
 };input.oninput=()=>{clearTimeout(timer);timer=setTimeout(render,180)};render()
}
function camera(facing){
 const vertical=innerHeight>innerWidth;
 return {width:{ideal:vertical?720:1280},height:{ideal:vertical?1280:720},frameRate:{ideal:30,max:30},facingMode:facing}
}
function connection(){
 const config={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'};
 try{return new RTCPeerConnection({...config,iceCandidatePoolSize:1})}catch{return new RTCPeerConnection(config)}
}
// Share the uplink across peers. Leave congestion control to WebRTC.
async function tune(s,e){
 if(!s.video||e.via||e.dead||s!==active||!e.pc?.remoteDescription||e.pc.signalingState!=='stable')return;
 const count=Math.max(1,s.edges.size);
 if(e.tuning||e.quality===count)return;
 e.tuning=true;
 try{
  const sender=e.pc.getSenders().find(x=>x.track?.kind==='video'),params=sender?.getParameters();
  if(!params?.encodings?.length)return;
  params.encodings[0].maxBitrate=Math.round(2500000/count);
  params.encodings[0].maxFramerate=count===1?30:22;
  await sender.setParameters(params);e.quality=count
 }catch{}finally{e.tuning=false;if(count!==s.edges.size)tune(s,e)}
}
function controls(s){
 const {$,stream}=s;
 $('.call-controls').replaceChildren();
 const toggle=(kind,b)=>{
  const t=stream.getTracks().find(x=>x.kind===kind);if(!t)return;
  t.enabled=!t.enabled;b.classList.toggle('off',!t.enabled);b.setAttribute('aria-pressed',String(!t.enabled));
  if(kind==='video'){
   if(s.rawVideo)s.rawVideo.enabled=t.enabled;
   $('.near').hidden=!t.enabled;
   s.source?.then(source=>source.resetCamera()).catch(()=>{})
  }
 };
 const mute=s.control('mute-call','Микрофон',mic,()=>toggle('audio',mute));
 s.control('output-call','Звук',output,()=>routes(s));
 mute.setAttribute('aria-pressed',String(flow.startMuted));mute.classList.toggle('off',flow.startMuted);
 if(s.video){
  const v=s.control('video-call','Камера',cam,()=>toggle('video',v));
  v.setAttribute('aria-pressed','false');
  const change=s.control('swap-call','Сменить',flip,async()=>{
   if(s.fxMode)return s.message('Сначала верните оригинал в меню фона');if(change.disabled)return;change.disabled=true;let next;const changed=[];const track=stream.getVideoTracks()[0];
   try{
    next=await navigator.mediaDevices.getUserMedia({video:camera({exact:s.front?'environment':'user'}),audio:false});
    if(active!==s){stop(next);return}
    const fresh=next.getVideoTracks()[0];fresh.enabled=track.enabled;
    for(const e of s.edges.values())if(e.pc&&!e.via){
     const sender=e.pc.getSenders().find(x=>x.track===track);
     if(sender){await sender.replaceTrack(fresh);changed.push(sender)}
    }
    if(s!==active){stop(next);return}
    fresh.enabled=track.enabled;
    stream.removeTrack(track);stream.addTrack(fresh);track.stop();s.front=!s.front;
    s.source?.then(source=>source.resetCamera()).catch(()=>{});
    $('.near').srcObject=stream;$('.near').style.transform=s.front?'scaleX(-1)':'none'
   }catch{await Promise.allSettled(changed.map(tx=>tx.replaceTrack(track)));stop(next);if(active===s)s.message('Другая камера недоступна')}finally{change.disabled=false}
  })
 }
 s.control('add-call','Добавить',people,()=>invite(s));s.hang()
}
function connected(s,e){
 if(active!==s||e.dead)return;
 e.live=true;e.tile.dataset.live='true';s.started??=Date.now();
 if(s.phase!=='connected'){
  s.phase='connected';s.$('.end-call span').textContent='Завершить';silence(s)
 }
 if(e.player.paused)play(s,e);
 if(s.video&&(!e.via&&e.player.videoWidth||e.via&&!e.canvas.hidden))s.modal.classList.add('has-picture')
}
function watch(s){
 if(active!==s)return;
 const now=Date.now(),elapsed=Math.floor((now-s.started)/1000);
 let label;
 if(s.phase==='incoming')label=s.video?'Входящий видеозвонок':'Входящий аудиозвонок';
 else if(s.phase==='preparing')label='Подключаем '+(s.video?'камеру и микрофон':'микрофон')+'…';
 else if(s.phase==='waiting')label='Вызов…';
 else{
  const edges=[...s.edges.values()],live=edges.filter(e=>e.live);
  if(live.length){
   label=Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
   if(live.some(e=>e.via))label+=' · Через сервер';
  }else label=s.started?'Возвращаем связь…':edges.some(e=>e.via)?'Подключаем через сервер…':'Соединяем…';
  if(s.video)s.modal.classList.toggle('has-picture',live.some(e=>e.via?!e.canvas.hidden:e.player.videoWidth>0));
  for(const e of edges){
   if(!e.via&&!e.live&&now>e.fallbackAt)fallback(s,e);
   if(e.via&&e.lastPacket&&now-e.lastPacket>6000){e.live=false;e.canvas.hidden=true;delete e.tile.dataset.live}
   if(e.via&&!e.live&&now-(e.lastPacket||e.viaAt)>22500&&edges.length===1)return leave(s,'Нет связи с собеседником. Проверьте сеть и перезвоните.')
  }
 }
 if(now>s.deadline&&['incoming','waiting','preparing'].includes(s.phase))return leave(s,'Нет ответа',s.phase!=='incoming');
 if(now-s.lastSeen>74000&&s.sent)return leave(s,'Связь с сервером потеряна');
 if(s.$('.call-line small').textContent!==label)s.$('.call-line small').textContent=label
}
async function signal(s,e,op,packet={}){
 if(s!==active||e.dead)return;
 const data=await rpc(op,s.id,e.peer,packet);
 if(active===s&&!e.dead)apply(s,data)
}
function fallback(s,e){
 if(e.dead||e.via||e.requested||active!==s)return;
 e.requested=true;
 signal(s,e,'relay').catch(()=>{e.requested=false;e.fallbackAt=Date.now()+1800;wake()})
}
async function relay(s,e,l){
 if(e.via||e.dead||s!==active)return;
 e.via=true;e.viaAt=Date.now();e.live=false;delete e.tile.dataset.live;clearTimeout(e.batching);
 e.pc?.close();e.player.srcObject=null;
 try{
  s.source??=makeSource(s.stream,s.ctx);
  const local=await s.source;
  if(e.dead||s!==active)return;
  const close=await streamRelay({client:db,edge:l,own:uid===l.a,ctx:s.ctx,local,screen:e.canvas,mix:relayOutput(s,e),
   interval:()=>[100,100,190,290][s.edges.size]||290,
   notify:()=>{e.lastPacket=Date.now();connected(s,e)},fail:()=>{if(e.dead||active!==s)return;e.live=false;delete e.tile.dataset.live;if(!e.failure||Date.now()-e.failure>3500){e.failure=Date.now();wake()}}});
  if(e.dead||s!==active){close();return}
  e.relay=close;play(s,e)
 }catch{if(s===active)s.message('Не удалось запустить резервную передачу')}
}
function attach(s,l){
 const peer=uid===l.a?l.b:l.a;
 const tile=document.createElement('div');tile.className='call-tile';
 const name=s.members.find(p=>p.id===peer)?.name||'NEX';
 tile.innerHTML='<i>'+avatar({name})+'</i>'+'<video playsinline autoplay class="far"></video>'+'<canvas hidden></canvas><span>'+esc(name)+'</span>';
 s.$('.participants').append(tile);
 const e={id:l.id,peer,tile,player:tile.querySelector('.far'),canvas:tile.querySelector('canvas'),chain:Promise.resolve(),ice:0,queue:[],fallbackAt:Date.now()+3500};
 if(!l.via)routeNewPlayer(s,e.player);
 s.edges.set(l.id,e);return e
}
async function negotiate(s,e,l){
 if(active!==s||e.dead||e.via)return;
 if(l.via)return relay(s,e,l);
 if(!e.pc){
  const pc=e.pc=s.warm||connection();s.warm=null;
  const incoming=new MediaStream();
  pc.ontrack=({track,streams})=>{
   if(e.via||e.dead)return;
   if(track.kind==='video'&&!s.video)return;
   const stream=incoming;
   if(!stream.getTrackById(track.id))stream.addTrack(track);
   if(e.player.srcObject!==stream)e.player.srcObject=stream;
   play(s,e);
   e.player.onresize=()=>{if(e.live&&s.video&&e.player.videoWidth)s.modal.classList.add('has-picture')}
  };
  const flush=()=>{
   clearTimeout(e.batching);e.batching=0;
   if(e.via||e.dead||s!==active||!e.queue.length)return;
   const batch=e.queue.splice(0,32);e.sentIce=true;
   signal(s,e,'ice',batch).catch(()=>{if(!e.dead&&!e.via)wake()});
   if(e.queue.length)e.batching=setTimeout(flush,45)
  };
  pc.onicecandidate=({candidate})=>{
   if(e.dead||e.via)return;
   if(!candidate)return flush();
   e.queue.push(candidate.toJSON());
   if(!e.batching)e.batching=setTimeout(flush,e.sentIce?70:25)
  };
  const change=()=>{
   if(e.dead||e.via||s!==active)return;
   const state=pc.connectionState||pc.iceConnectionState;
   if(state==='failed'||pc.iceConnectionState==='failed')fallback(s,e);
   if(state==='disconnected'||pc.iceConnectionState==='disconnected'){e.live=false;delete e.tile.dataset.live;e.fallbackAt=Date.now()+2400}
   if(state==='connected'||state==='completed'){e.fallbackAt=Math.max(e.fallbackAt,Date.now()+2200);tune(s,e);verifyStream(s,e)}
  };
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=change;
  for(const t of s.stream.getTracks())pc.addTrack(t,s.stream);
  if(!s.video&&uid===l.a)pc.addTransceiver?.('video',{direction:'sendrecv',streams:[s.stream]});
  if(uid===l.a){
   await pc.setLocalDescription(await pc.createOffer());
   await signal(s,e,'offer',{sdp:pc.localDescription.sdp})
  }
 }
 const pc=e.pc;
 if(!pc.remoteDescription){
  if(uid===l.b&&l.offer){
   await pc.setRemoteDescription({type:'offer',sdp:l.offer});
   if(!s.video){
    const future=pc.getTransceivers().find(t=>t.receiver.track.kind==='video'&&t.mid!==null);
    if(future){future.direction='sendrecv';future.sender.setStreams?.(s.stream)}
   }
   await pc.setLocalDescription(await pc.createAnswer());
   await signal(s,e,'answer',{sdp:pc.localDescription.sdp})
  }else if(uid===l.a&&l.answer)await pc.setRemoteDescription({type:'answer',sdp:l.answer})
 }
 tune(s,e);
 if(pc.remoteDescription)while(e.ice<l.ice.length&&!e.via)await pc.addIceCandidate(l.ice[e.ice++]).catch(()=>{})
}
async function verifyStream(s,e){
 if(e.probing)return;e.probing=true;
 let last=0,moved=Date.now();
 while(active===s&&!e.via&&!e.dead){
  try{
   const stats=[...(await e.pc.getStats()).values()].filter(x=>x.type==='inbound-rtp');
   const a=stats.find(x=>(x.kind||x.mediaType)==='audio');
   if(e.dead||s!==active||e.via)return;
   if(a?.bytesReceived>last&&e.player.readyState>=2&&(!s.video||stats.some(x=>(x.kind||x.mediaType)==='video'&&(x.framesDecoded||e.player.videoWidth)>0))){
    last=a.bytesReceived;moved=Date.now();connected(s,e)
   }else if(Date.now()-moved>8000)fallback(s,e)
  }catch{if(!e.player.paused&&e.player.currentTime>0)connected(s,e)}
  await new Promise(r=>setTimeout(r,e.live?1650:140))
 }
}
function apply(s,row){
 if(s!==active||!row)return;
 s.lastSeen=Date.now();
 if(row.end)return leave(s,reasons[row.end],false);
 if(s.rev>=row.rev||!row.room||row.ring)return;
 s.rev=row.rev;s.members=row.people;s.sent=true;
 if(row.links.length){
  silence(s);if(!s.started)s.phase='connecting'
 }else if(s.phase!=='waiting'){s.phase='waiting';s.deadline=Date.now()+52000;ring(s,false)}
 for(const e of s.edges.values())if(!row.links.some(l=>l.id===e.id)){free(e);s.edges.delete(e.id)}
 for(const link of row.links){
  const e=s.edges.get(link.id)||attach(s,link);
  if(link.via)relay(s,e,link);
  else e.chain=e.chain.then(()=>negotiate(s,e,link)).catch(()=>fallback(s,e))
 }
 s.modal.classList.toggle('conference',s.edges.size>1);
 s.modal.dataset.count=s.edges.size;s.features?.changed();
 const others=row.people.filter(p=>p.id!==uid);
 if(others.length>1)s.$('.call-line strong').textContent='Участники · '+(s.edges.size+1);
 else if(others[0]&&s.$('.call-line strong').textContent!==others[0].name)s.name(others[0]);
 s.$('.add-call').disabled=s.members.length>=4;
 watch(s)
}
async function join(s){
 if(active!==s||s.joining)return;
 s.joining=true;s.phase='preparing';silence(s);
 try{
  if(navigator.audioSession){s.priorAudioType=navigator.audioSession.type;navigator.audioSession.type='play-and-record'}
 }catch{}
 s.ctx=unlockSound();
 s.$('.answer-call')?.remove();watch(s);
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('permissions');
  try{s.warm=connection()}catch{}
  prepareRelay(s.ctx).catch(()=>{});
  const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,sampleRate:{ideal:48000},channelCount:{ideal:1}},video:s.video?camera('user'):false});
  if(s!==active){stop(media);return}
  s.stream=media;
  if(flow.startMuted)for(const track of media.getAudioTracks())track.enabled=false;
  if(s.video){const v=s.$('.near');v.srcObject=media;v.hidden=false;v.play().catch(()=>{})}
  controls(s);
  s.features=meeting(s,db,uid,device,async()=>{
   const fresh=await navigator.mediaDevices.getUserMedia({video:camera('user'),audio:false});
   if(s!==active){stop(fresh);return}
   const track=fresh.getVideoTracks()[0];
   try{
    for(const e of s.edges.values())if(!e.via){
     const tx=e.pc.getTransceivers().find(t=>t.receiver.track.kind==='video'&&t.currentDirection==='sendrecv');
     if(!tx)throw Error();await tx.sender.replaceTrack(track)
    }
    if(s!==active){stop(fresh);return}
    for(const e of s.edges.values())if(!e.via){
     const remote=e.pc.getReceivers().find(r=>r.track.kind==='video')?.track;
     if(remote&&e.player.srcObject){e.player.srcObject.addTrack(remote);e.player.srcObject=new MediaStream(e.player.srcObject.getTracks());play(s,e)}
    }
    media.addTrack(track);s.video=true;s.source?.then(x=>x.resetCamera());
    const v=s.$('.near');v.srcObject=media;v.hidden=false;v.play().catch(()=>{});
    controls(s);preferOutput(s)
   }catch(err){stop(fresh);throw err}
  });
  s.deviceChange=()=>preferOutput(s);
  navigator.mediaDevices.addEventListener?.('devicechange',s.deviceChange);
  const routing=preferOutput(s);
  const savedDB=db,token=device;
  s.entering=true;
  const row=await enterRoom(s);
  await routing;
  if(!row)throw Error('empty response');
  if(s!==active){savedDB.rpc('nex_rtc',{op:'leave',rid:s.id,device_id:token}).then(()=>{});return}
  s.sent=true;s.joining=false;apply(s,row);wake()
 }catch(err){
  if(s===active)leave(s,err.message==='permissions'?'Браузер не открыл микрофон. Проверьте разрешения.':errorText(err))
 }
}
function wake(){checkAt=0;if(polling)pending=true;else sync()}
async function sync(){
 if(!uid||polling||(!active&&document.hidden))return;
 const s=active,token=device;
 if(s&&(!s.sent||s.joining))return;
 polling=true;
 const linking=s&&(s.phase==='connecting'||[...s.edges.values()].some(e=>!e.live));
 checkAt=Date.now()+(s?(linking?480:s.phase==='connected'?7200:1150):(subscribed?4600:2600));
 try{
  const row=await rpc(s?'read':'incoming',s?.id,null,{},s?.rev??-1);
  if(!row||token!==device||active!==s)return;
  if(s){if(!s.joining)apply(s,row);return}
  if(!row.ring)return;
  if(!flow.calls||document.documentElement.dataset.locked){await rpc('leave',row.room);return}
  const inc=panel({id:row.inviter,display_name:'Пользователь NEX'},row.video,true,row.room);
  inc.deadline=Date.now()+Math.max(1000,row.remaining);
  Promise.resolve(lookup(row.inviter)).then(p=>{if(p&&inc===active&&inc.phase==='incoming')inc.name(p)}).catch(()=>{})
 }catch{if(s===active&&s)checkAt=Date.now()+1700}
 finally{polling=false;if(pending){pending=false;wake()}}
}
export const calls={
 previewRingtone,
 start(client,id,find,recent,ring=()=>0){this.stop();ringFor=ring;db=client;uid=id;lookup=find;contacts=recent;device=crypto.randomUUID();
  tick=setInterval(()=>{if(Date.now()>=checkAt)sync()},180);wake()
 },
 stop(){stopPreview();subscribed=false;clearInterval(tick);leave(active,'');uid=null;db=null;device=null},
 realtime(ready){subscribed=ready;wake()},
 receive:wake,
 dial(p,video){if(uid&&p&&uid!==p.id&&!active)join(panel(p,video,false,crypto.randomUUID()))},
 choose(p){
  if(!uid||!p||active)return;
  const d=popup('Позвонить','<div class="dial-person"><i>'+avatar(p)+'</i><strong>'+esc(p.display_name)+'</strong><small>@'+esc(p.username)+'</small></div><div class="dial-modes"><button data-audio><i>'+phone+'</i>Аудиозвонок</button><button data-video><i>'+cam+'</i>Видеозвонок</button></div>');
  d.classList.add('dial-card');d.querySelector('.dismiss').blur();
  d.querySelectorAll('.dial-modes button').forEach(b=>b.onclick=()=>{d.close();this.dial(p,b.hasAttribute('data-video'))})
 },icon:phone
};
function resumeCall(){
 const s=active;
 if(s?.stream){
  if(s.ctx?.state!=='running')s.ctx?.resume().catch(()=>{});
  if(s.video&&s.stream.getVideoTracks()[0]?.enabled)s.$('.near').play().catch(()=>{});
  for(const e of s.edges.values())if(e.player.paused)play(s,e);
  preferOutput(s)
 }
 wake()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeCall()});
window.addEventListener('online',resumeCall);
window.addEventListener('pagehide',()=>leave(active,''));
