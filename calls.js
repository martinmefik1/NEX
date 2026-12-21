import {popup,line} from './pulse.js?v=140';
import {hint} from './capture.js?v=140';
import {unlockSound,notificationPrefs} from './extras.js?v=140';
import {flow} from './flow.js?v=140';
const phone='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="M5 3h3l2 5-2.6 2A16 16 0 0 0 14 16.6l2-2.6 5 2v3c0 1-1 2-2 2C10 20 4 14 3 5c0-1 1-2 2-2Z"/></svg>';
const cam='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.85"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></svg>';
const mic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.85"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4"/></svg>';
const flip='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><path d="M3 9a9 9 0 0 1 16-3l1 2m0-5v5h-5m6 7a9 9 0 0 1-16 3l-1-2m0 5v-5h5"/></svg>';
import {makeSource,streamRelay} from './relay.js?v=140';
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="'+d+'"/></svg>';
const output=svg('M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 4q7 8 0 16');
const people=svg('M15 20a7 7 0 0 0-14 0 M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M15 10h8m-4-4v8');
const xicon=svg('M6 6l12 12M6 18 18 6');
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';');
const stop=stream=>stream?.getTracks().forEach(t=>t.stop());
let db,uid,lookup,contacts,device,active,tick,checkAt=0,polling=false,pending=false;
const reasons={declined:'Вызов отклонён',missed:'Нет ответа',answered:'Вызов принят на другом устройстве',ended:'Звонок завершён'};
const avatar=p=>/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p?.avatar_url)?'<img alt="" src="'+p.avatar_url+'">':esc((p?.display_name||p?.name||'N').slice(0,1).toUpperCase());
const rpc=async(op,room=null,other=null,packet={},known=-1)=>{
 const {data,error}=await db.rpc('nex_rtc',{op,rid:room,device_id:device,other_id:other,packet,known});
 if(error)throw error;
 return data
};
function errorText(e){
 const text=String(e?.message||'');
 if(text.includes('busy'))return 'Собеседник занят';
 if(text.includes('already active'))return 'Другой вызов ещё активен. Дождитесь его завершения.';
 if(text.includes('room full'))return 'В звонке уже четыре человека';
 if(text.includes('already invited'))return 'Этот контакт уже приглашён';
 if(text.includes('rate limit'))return 'Подождите минуту и попробуйте снова';
 if(e?.name==='NotAllowedError')return 'Для звонка разрешите доступ к микрофону и камере';
 if(e?.name==='NotReadableError')return 'Камера или микрофон заняты';
 return 'Ошибка связи. Проверьте подключение и повторите звонок.'
}
function silence(s){
 clearInterval(s.bell);s.bell=0;
 for(const n of s.notes)try{n.stop()}catch{}
 s.notes.clear()
}
function ring(s,inbound){
 silence(s);
 const play=()=>{
  const ctx=unlockSound();
  if(!ctx||!notificationPrefs().sound||!flow.volume||flow.ringtone===false)return;
  const melody=inbound?[[0,587,.34],[.17,740,.35],[.35,880,.57],[.84,740,.26],[1,659,.63]]:[[0,425,.78],[.03,449,.74]];
  for(const [offset,freq,duration] of melody){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset+.015;
   osc.type='sine';osc.frequency.value=freq;
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(flow.volume*(inbound?.0023:.00092),t+.035);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain);gain.connect(ctx.destination);s.notes.add(osc);
   osc.onended=()=>{osc.disconnect();gain.disconnect();s.notes.delete(osc)};
   osc.start(t);osc.stop(t+duration+.01)
  }
 };
 play();s.bell=setInterval(play,inbound?3380:3680)
}
function free(edge){
 edge.dead=true;edge.pc?.close();edge.relay?.();clearTimeout(edge.batching);
 edge.player.pause();edge.player.srcObject=null;edge.tile.remove()
}
function leave(s,message,report=true){
 if(!s||s!==active)return;
 active=null;silence(s);clearInterval(s.clock);clearTimeout(s.noteTimer);
 if(report&&s.sent)rpc('leave',s.id).catch(()=>{});
 s.edges.forEach(free);s.source?.then(src=>src.close()).catch(()=>{});
 stop(s.stream);s.modal.close();s.modal.remove();
 if(message)hint(message);checkAt=Date.now()+1300
}
function panel(p,video,incoming,id){
 const modal=popup('Звонок','<div class="call-area"><div class="participants"></div><video playsinline muted autoplay class="near" hidden></video><div class="call-line"><span></span><strong></strong><small></small></div><div class="call-msg" role="status" hidden></div><button class="hear" hidden>Включить звук</button><div class="call-controls"></div><section class="call-sheet" hidden></section></div>');
 modal.classList.add('in-call');modal.setAttribute('aria-label','Звонок');
 const $=q=>modal.querySelector(q);
 const s=active={id,video,modal,$,incoming,phase:incoming?'incoming':'preparing',sent:incoming,notes:new Set(),edges:new Map(),members:[],rev:-1,front:true,deadline:Date.now()+52000,other:p.id,sink:'',lastSeen:Date.now()};
 s.name=person=>{$('.call-line strong').textContent=person.display_name||person.name;$('.call-line span').innerHTML=avatar(person)};
 s.name(p);
 s.message=t=>{const el=$('.call-msg');el.textContent=t;el.hidden=false;clearTimeout(s.noteTimer);s.noteTimer=setTimeout(()=>el.hidden=true,3700)};
 s.control=(key,label,icon,fn)=>{
  const b=document.createElement('button');b.className=key;b.type='button';b.innerHTML='<i>'+icon+'</i><span>'+label+'</span>';b.onclick=fn;$('.call-controls').append(b);return b
 };
 const end=()=>leave(s,'Звонок завершён');
 s.hang=()=>s.control('end-call',s.phase==='incoming'?'Отклонить':s.phase==='connected'?'Завершить':'Отмена',phone,end);
 modal.oncancel=e=>{e.preventDefault();if(!$('.call-sheet').hidden)$('.call-sheet').hidden=true;else end()};
 modal.addEventListener('close',()=>{if(s===active)end()});modal.addEventListener('keydown',e=>e.stopPropagation());
 s.hang();
 $('.hear').onclick=()=>{unlockSound();$('.hear').hidden=true;s.edges.forEach(e=>play(s,e))};
 if(incoming){s.control('answer-call','Ответить',video?cam:phone,()=>join(s));ring(s,true)}
 s.clock=setInterval(()=>watch(s),500);watch(s);return s
}
function play(s,e){
 if(e.dead||active!==s||!e.player.srcObject)return;
 e.player.play().catch(()=>{if(!e.dead&&s===active&&e.player.paused)s.$('.hear').hidden=false})
}
function sheet(s,title,html){
 const el=s.$('.call-sheet');el.hidden=false;
 el.innerHTML='<header><b>'+title+'</b><button aria-label="Закрыть">'+xicon+'</button></header>'+html;
 el.querySelector('button').onclick=()=>el.hidden=true;return el
}
async function routes(s){
 const md=navigator.mediaDevices,supported=typeof HTMLMediaElement.prototype.setSinkId==='function';
 const el=sheet(s,'Куда вывести звук','<div class="routes"></div><p></p>');
 const list=el.querySelector('.routes'),note=el.querySelector('p');
 const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 note.textContent=iphone?'На iPhone откройте Пункт управления, нажмите значок вывода звука и выберите iPhone или подключённые Bluetooth-наушники.':'Подключите наушники или колонку в настройках Bluetooth. Если нужного устройства нет в списке, выберите его в настройках звука системы.';
 const option=(icon,label,fn,selected=false)=>{
  const b=document.createElement('button');b.innerHTML=icon+'<span>'+esc(label)+'</span>'+(selected?'✓':'');b.onclick=fn;list.append(b)
 };
 const choose=async(id,label)=>{
  try{
   await Promise.all([...s.edges.values()].map(e=>e.player.setSinkId(id)));s.sink=id;
   s.message(label);el.hidden=true
  }catch{note.textContent='Не удалось переключить звук. Выберите устройство в системе.'}
 };
 if(supported){
  option(output,'Системный выход',()=>choose('','Звук системы'),!s.sink);
  if(md.selectAudioOutput)option(output,'Выбрать устройство…',async()=>{
   try{const d=await md.selectAudioOutput();await choose(d.deviceId,d.label||'Выход выбран')}catch(err){if(err.name!=='AbortError')note.textContent='Разрешите выбор аудиоустройства в браузере.'}
  });
  const devices=await md.enumerateDevices().catch(()=>[]);
  for(const d of devices.filter(d=>d.kind==='audiooutput'&&d.deviceId&&d.deviceId!=='default')){
   const name=d.label||'Аудиоустройство';
   option(output,name,()=>choose(d.deviceId,name),s.sink===d.deviceId)
  }
 }
 const media=[...s.edges.values()][0]?.player;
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
function controls(s){
 const {$,stream}=s;
 $('.call-controls').replaceChildren();
 const toggle=(kind,b)=>{
  const t=stream.getTracks().find(x=>x.kind===kind);if(!t)return;
  t.enabled=!t.enabled;b.classList.toggle('off',!t.enabled);b.setAttribute('aria-pressed',String(!t.enabled));
  if(kind==='video')$('.near').hidden=!t.enabled
 };
 const mute=s.control('mute-call','Микрофон',mic,()=>toggle('audio',mute));
 s.control('output-call','Звук',output,()=>routes(s));
 if(s.video){
  const v=s.control('video-call','Камера',cam,()=>toggle('video',v));
  const change=s.control('swap-call','Сменить',flip,async()=>{
   if(change.disabled)return;change.disabled=true;let next;
   try{
    const track=stream.getVideoTracks()[0];
    next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:s.front?'environment':'user'}},audio:false});
    if(active!==s){stop(next);return}
    const fresh=next.getVideoTracks()[0];fresh.enabled=track.enabled;
    for(const e of s.edges.values())if(e.pc&&!e.via)await e.pc.getSenders().find(x=>x.track===track)?.replaceTrack(fresh);
    stream.removeTrack(track);track.stop();stream.addTrack(fresh);s.front=!s.front;
    $('.near').srcObject=stream;$('.near').style.transform=s.front?'scaleX(-1)':'none'
   }catch{stop(next);s.message('Другая камера недоступна')}finally{change.disabled=false}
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
   if(s.video&&live.some(e=>e.via&&!e.canvas.hidden||e.player.videoWidth))s.modal.classList.add('has-picture')
  }else label=edges.some(e=>e.via)?'Подключаем через сервер…':s.started?'Возвращаем связь…':'Соединяем…';
  for(const e of edges){
   if(!e.via&&!e.live&&now>e.fallbackAt)fallback(s,e);
   if(e.via&&e.lastPacket&&now-e.lastPacket>6000)e.live=false;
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
 e.via=true;e.viaAt=Date.now();e.live=false;
 e.pc?.close();e.player.srcObject=null;
 try{
  s.source??=makeSource(s.stream,s.ctx);
  const local=await s.source;
  if(e.dead||s!==active)return;
  const close=await streamRelay({client:db,edge:l,own:uid===l.a,ctx:s.ctx,local,screen:e.canvas,player:e.player,
   interval:()=>[135,135,205,315][s.edges.size]||315,
   notify:()=>{e.lastPacket=Date.now();connected(s,e)},fail:()=>{e.live=false;wake()}});
  if(e.dead||s!==active){close();return}
  e.relay=close;play(s,e)
 }catch{if(s===active)s.message('Не удалось запустить резервную передачу')}
}
function attach(s,l){
 const peer=uid===l.a?l.b:l.a;
 const tile=document.createElement('div');tile.className='call-tile';
 const name=s.members.find(p=>p.id===peer)?.name||'NEX';
 tile.innerHTML='<i>'+avatar({name})+'</i>'+(s.video?'<video playsinline autoplay class="far"></video>':'<audio autoplay class="far"></audio>')+'<canvas hidden></canvas><span>'+esc(name)+'</span>';
 s.$('.participants').append(tile);
 const e={id:l.id,peer,tile,player:tile.querySelector('.far'),canvas:tile.querySelector('canvas'),chain:Promise.resolve(),ice:0,queue:[],fallbackAt:Date.now()+7200};
 if(s.sink)e.player.setSinkId?.(s.sink).catch(()=>{});
 s.edges.set(l.id,e);return e
}
async function negotiate(s,e,l){
 if(active!==s||e.dead||e.via)return;
 if(l.via)return relay(s,e,l);
 if(!e.pc){
  const pc=e.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
  const incoming=new MediaStream();
  pc.ontrack=({track,streams})=>{
   if(e.via||e.dead)return;
   const stream=streams?.[0]||incoming;
   if(!stream.getTrackById(track.id))stream.addTrack(track);
   if(e.player.srcObject!==stream)e.player.srcObject=stream;
   play(s,e);
   e.player.onresize=()=>{if(e.live&&s.video&&e.player.videoWidth)s.modal.classList.add('has-picture')}
  };
  pc.onicecandidate=({candidate})=>{
   if(e.dead||e.via||!candidate)return;
   e.queue.push(candidate.toJSON());
   if(!e.batching)e.batching=setTimeout(()=>{
    e.batching=0;if(!e.via)signal(s,e,'ice',e.queue.splice(0,32)).catch(()=>wake())
   },130)
  };
  const change=()=>{
   if(e.dead||e.via||s!==active)return;
   const state=pc.connectionState||pc.iceConnectionState;
   if(state==='failed'||pc.iceConnectionState==='failed')fallback(s,e);
   if(state==='disconnected'||pc.iceConnectionState==='disconnected'){e.live=false;e.fallbackAt=Date.now()+3900}
   if(state==='connected'||state==='completed')verifyStream(s,e)
  };
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=change;
  for(const t of s.stream.getTracks())pc.addTrack(t,s.stream);
  if(uid===l.a){
   await pc.setLocalDescription(await pc.createOffer());
   await signal(s,e,'offer',{sdp:pc.localDescription.sdp})
  }
 }
 const pc=e.pc;
 if(!pc.remoteDescription){
  if(uid===l.b&&l.offer){
   await pc.setRemoteDescription({type:'offer',sdp:l.offer});
   await pc.setLocalDescription(await pc.createAnswer());
   await signal(s,e,'answer',{sdp:pc.localDescription.sdp})
  }else if(uid===l.a&&l.answer)await pc.setRemoteDescription({type:'answer',sdp:l.answer})
 }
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
  await new Promise(r=>setTimeout(r,e.live?1650:260))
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
 s.modal.dataset.count=s.edges.size;
 const others=row.people.filter(p=>p.id!==uid);
 if(others.length>1)s.$('.call-line strong').textContent='Участники · '+(s.edges.size+1);
 else if(others[0]&&s.$('.call-line strong').textContent!==others[0].name)s.name(others[0]);
 s.$('.add-call').disabled=s.members.length>=4;
 watch(s)
}
async function join(s){
 if(active!==s||s.joining)return;
 s.joining=true;s.phase='preparing';silence(s);s.ctx=unlockSound();
 s.$('.answer-call')?.remove();watch(s);
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('permissions');
  const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:s.video?{width:{ideal:640},height:{ideal:640},frameRate:{ideal:22,max:30},facingMode:'user'}:false});
  if(s!==active){stop(media);return}
  s.stream=media;
  if(s.video){const v=s.$('.near');v.srcObject=media;v.hidden=false;v.play().catch(()=>{})}
  controls(s);const savedDB=db,token=device;
  const row=await rpc(s.incoming?'accept':'start',s.id,s.incoming?null:s.other,{video:s.video});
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
 polling=true;checkAt=Date.now()+(s?(s.phase==='connected'?7200:1450):7800);
 try{
  const row=await rpc(s?'read':'incoming',s?.id,null,{},s?.rev??-1);
  if(!row||token!==device||active!==s)return;
  if(s){if(!s.joining)apply(s,row);return}
  if(!row.ring)return;
  if(!flow.calls){await rpc('leave',row.room);return}
  const inc=panel({id:row.inviter,display_name:'Пользователь NEX'},row.video,true,row.room);
  inc.deadline=Date.now()+Math.max(1000,row.remaining);
  const p=await lookup(row.inviter);if(p&&inc===active)inc.name(p)
 }catch{if(s===active&&s)checkAt=Date.now()+1700}
 finally{polling=false;if(pending){pending=false;wake()}}
}
export const calls={
 start(client,id,find,recent){this.stop();db=client;uid=id;lookup=find;contacts=recent;device=crypto.randomUUID();
  tick=setInterval(()=>{if(Date.now()>=checkAt)sync()},650);wake()
 },
 stop(){clearInterval(tick);leave(active,'');uid=null;db=null;device=null},
 receive:wake,
 dial(p,video){if(uid&&p&&uid!==p.id&&!active)join(panel(p,video,false,crypto.randomUUID()))},
 choose(p){
  if(!uid||!p||active)return;
  const d=popup('Позвонить','<div class="dial-person"><i>'+avatar(p)+'</i><strong>'+esc(p.display_name)+'</strong><small>@'+esc(p.username)+'</small></div><div class="dial-modes"><button data-audio><i>'+phone+'</i>Аудиозвонок</button><button data-video><i>'+cam+'</i>Видеозвонок</button></div>');
  d.classList.add('dial-card');d.querySelector('.dismiss').blur();
  d.querySelectorAll('.dial-modes button').forEach(b=>b.onclick=()=>{d.close();this.dial(p,b.hasAttribute('data-video'))})
 },icon:phone
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
window.addEventListener('pagehide',()=>leave(active,''));
