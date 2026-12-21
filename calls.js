import {popup,line} from './pulse.js?v=130';
import {hint} from './capture.js?v=130';
import {playTone} from './extras.js?v=130';
import {flow} from './flow.js?v=130';
const phone='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="M5 3h3l2 5-2.6 2A16 16 0 0 0 14 16.6l2-2.6 5 2v3c0 1-1 2-2 2C10 20 4 14 3 5c0-1 1-2 2-2Z"/></svg>';
const cam='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.85"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></svg>';
const mic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.85"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4"/></svg>';
const flip='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><path d="M3 9a9 9 0 0 1 16-3l1 2m0-5v5h-5m6 7a9 9 0 0 1-16 3l-1-2m0 5v-5h5"/></svg>';
const statuses={ended:'Звонок завершён',declined:'Вызов отклонён',busy:'Собеседник занят'};
const stop=s=>s?.getTracks().forEach(x=>x.stop());
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let client,uid,lookup,active,tick,revision=0,lastSync=0;
const table=()=>client.from('nex_calls');
function close(s,message,reason){
 if(!s||active!==s)return;
 active=null;clearInterval(s.timer);clearInterval(s.bell);clearTimeout(s.timeout);clearTimeout(s.drop);
 s.pc?.close();stop(s.stream);
 for(const media of s.modal.querySelectorAll('audio,video')){media.pause();media.srcObject=null}
 s.modal.close();s.modal.remove();
 if(s.sent&&reason)table().update({state:reason}).eq('id',s.id).then(()=>{},()=>{});
 if(message)hint(message)
}
function timeout(s,ms,message){clearTimeout(s.timeout);s.timeout=setTimeout(()=>close(s,message,'ended'),ms)}
function panel(person,video,incoming,id){
 const modal=popup('NEX','<div class="call-area">'+(video?'<video playsinline autoplay class="far"></video>':'<audio autoplay class="far"></audio>')+'<video playsinline autoplay muted class="near" hidden></video><div class="call-line"><span></span><strong></strong><small></small></div><button class="hear" hidden>Включить звук</button><div class="call-controls"></div></div>');
 modal.classList.add('in-call');
 const $=q=>modal.querySelector(q);
 const s=active={modal,$,id,video,sent:incoming,incoming,phase:incoming?'incoming':'ready',front:true,other:person.id};
 s.status=t=>$('.call-line small').textContent=t;
 s.name=p=>{$('.call-line strong').textContent=p.display_name;$('.call-line span').textContent=p.display_name.slice(0,1).toUpperCase();
 if(/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p.avatar_url||'')) {const img=document.createElement('img');img.src=p.avatar_url;$('.call-line span').replaceChildren(img)}};
 s.name(person);
 s.control=(key,label,icon,fn)=>{
  const b=document.createElement('button');b.className=key;b.type='button';b.innerHTML='<i>'+icon+'</i><span>'+label+'</span>';b.onclick=fn;$('.call-controls').append(b);return b
 };
 s.hang=()=>close(s,'Звонок завершён',s.phase==='incoming'?'declined':'ended');
 modal.oncancel=e=>{e.preventDefault();s.hang()};modal.addEventListener('close',()=>{if(s===active)s.hang()});
 modal.addEventListener('keydown',e=>e.stopPropagation());
 s.control('end-call',incoming?'Отклонить':'Отмена',phone,s.hang);
 s.status(incoming?(video?'Входящий видеозвонок':'Входящий аудиозвонок'):'Запрашиваем доступ…');
 if(incoming){
  s.control('answer-call','Ответить',video?cam:phone,()=>connect(s));
  playTone(false);s.bell=setInterval(()=>playTone(false),3000)
 }
 timeout(s,45000,'Нет ответа');return s
}
function controls(s){
 const {$,stream}=s;
 $('.call-controls').replaceChildren();
 const mute=s.control('mute-call','Микрофон',mic,()=>toggle('audio',mute));
 const toggle=(kind,b)=>{
  const t=stream.getTracks().find(x=>x.kind===kind);if(!t)return;
  t.enabled=!t.enabled;b.classList.toggle('off',!t.enabled);b.setAttribute('aria-pressed',String(!t.enabled));
  if(kind==='video')$('.near').hidden=!t.enabled
 };
 if(s.video){
  const v=s.control('video-call','Камера',cam,()=>toggle('video',v));
  const change=s.control('swap-call','Сменить',flip,async()=>{
   if(change.disabled)return;change.disabled=true;let next;
   try{
    const track=stream.getVideoTracks()[0],sender=s.pc.getSenders().find(x=>x.track===track);
    next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:s.front?'environment':'user'}},audio:false});
    if(active!==s){stop(next);return}
    const fresh=next.getVideoTracks()[0];fresh.enabled=track.enabled;
    await sender.replaceTrack(fresh);stream.removeTrack(track);track.stop();stream.addTrack(fresh);s.front=!s.front;
    $('.near').srcObject=stream;$('.near').style.transform=s.front?'scaleX(-1)':'none'
   }catch{stop(next);s.status('Другая камера недоступна')}finally{change.disabled=false}
  })
 }
 s.control('end-call','Завершить',phone,s.hang)
}
async function gather(pc,description){
 await pc.setLocalDescription(description);
 if(pc.iceGatheringState!=='complete'){
  await Promise.race([wait(4100),new Promise(resolve=>pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')resolve()})]);
  pc.onicegatheringstatechange=null;
 }
 if(!pc.localDescription?.sdp.includes('a=candidate:'))throw Error('network');
 return pc.localDescription.sdp
}
async function connect(s){
 if(active!==s||!['ready','incoming'].includes(s.phase))return;
 clearInterval(s.bell);s.phase='preparing';s.$('.answer-call')?.remove();
 s.status('Подключаем микрофон'+(s.video?' и камеру':'')+'…');
 let got=false;
 try{
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error('permissions');
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:s.video?{width:{ideal:720},height:{ideal:720},facingMode:'user',frameRate:{ideal:24}}:false});
  if(active!==s){stop(stream);return}
  got=true;s.stream=stream;
  if(s.video){const v=s.$('.near');v.srcObject=stream;v.hidden=false;v.play().catch(()=>{})}
  const pc=s.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
  for(const t of stream.getTracks())pc.addTrack(t,stream);
  controls(s);s.status('Соединяем…');
  const remote=s.$('.far'),hear=s.$('.hear'),remoteStream=new MediaStream();
  remote.srcObject=remoteStream;
  hear.onclick=()=>remote.play().then(()=>hear.hidden=true).catch(()=>{});
  pc.ontrack=({track})=>{
   remoteStream.addTrack(track);remote.play().then(()=>hear.hidden=true).catch(()=>{if(remote.paused)hear.hidden=false});
   if(track.kind==='video'){remote.onplaying=()=>{if(remote.videoWidth)s.modal.classList.add('has-picture')};remote.onresize=remote.onplaying}
  };
  pc.onconnectionstatechange=()=>{
   if(active!==s)return;
   if(pc.connectionState==='connected'){
    clearTimeout(s.timeout);clearTimeout(s.drop);s.phase='connected';s.start??=Date.now();clearInterval(s.timer);
    const clock=()=>{const t=Math.floor((Date.now()-s.start)/1000);s.status(Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))};
    clock();s.timer=setInterval(clock,1000)
   }else if(pc.connectionState==='failed')close(s,'Сеть не пропустила прямой звонок','ended');
   else if(pc.connectionState==='disconnected'){s.status('Восстанавливаем связь…');clearTimeout(s.drop);s.drop=setTimeout(()=>close(s,'Связь прервалась','ended'),14000)}
  };
  if(s.incoming){
   await pc.setRemoteDescription({type:'offer',sdp:s.offer});
   const answer=await gather(pc,await pc.createAnswer());
   if(active!==s)return;s.phase='connecting';timeout(s,24000,'Не удалось установить прямое соединение');
   const res=await table().update({state:'accepted',answer}).eq('id',s.id).eq('state','ringing').select('id').single();
   if(res.error||!res.data)throw Error('answer')
  }else{
   const offer=await gather(pc,await pc.createOffer());
   if(active!==s)return;
   const dest=table(),res=await dest.insert({id:s.id,callee:s.other,video:s.video,offer});
   if(res.error)throw Error('offer');
   if(active!==s){await table().update({state:'ended'}).eq('id',s.id);return}
   s.sent=true;s.phase='waiting';s.status('Вызов…');timeout(s,44500,'Нет ответа');sync()
  }
 }catch(e){console.warn('Call status',e.name,e.message);if(s===active)close(s,got?'Не получилось соединиться. Проверьте сеть.':'Разрешите доступ к микрофону'+(s.video?' и камере':'')+' в браузере',s.incoming?'declined':'ended')}
}
async function receive(row){
 if(!uid||!row?.id||![row.callee,row.caller].includes(uid))return;
 const s=active;
 if(row.id===s?.id){
  if(statuses[row.state])return close(s,statuses[row.state]);
  if(row.state==='accepted'){
   if(s.phase==='incoming')return close(s,'Вызов принят на другом устройстве');
   if(!s.incoming&&s.phase==='waiting'&&row.answer){
    s.phase='connecting';s.status('Соединяем…');timeout(s,24000,'Не удалось установить прямое соединение');
    try{await s.pc.setRemoteDescription({type:'answer',sdp:row.answer})}catch{close(s,'Ошибка подключения','ended')}
   }
  }
  return
 }
 if(row.state!=='ringing'||row.callee!==uid||!row.offer||Date.parse(row.expires_at)<Date.now())return;
 if(s||!flow.calls){await table().update({state:'busy'}).eq('id',row.id).eq('state','ringing');return}
 const inc=panel({id:row.caller,display_name:'Пользователь NEX'},row.video,true,row.id);inc.offer=row.offer;
 timeout(inc,Math.max(500,Date.parse(row.expires_at)-Date.now()),'Пропущенный вызов');
 try{const p=await lookup(row.caller);if(inc===active&&p)inc.name(p)}catch{}
}
async function sync(){
 if(!uid||document.hidden)return;
 const g=revision,s=active;
 try{
  if(s&&!s.sent)return;
  const r=s?await table().select('id,caller,callee,state,answer').eq('id',s.id).maybeSingle():
    await table().select('*').eq('callee',uid).eq('state','ringing').gt('expires_at',new Date().toISOString()).limit(1).maybeSingle();
  if(g===revision&&r.data&&s===active)receive(r.data)
 }catch{}
}
export const calls={
 start(db,me,find){this.stop();client=db;uid=me;lookup=find;lastSync=0;
  tick=setInterval(()=>{if(Date.now()-lastSync>(active?.phase==='connected'?12000:active?1800:8000)){lastSync=Date.now();sync()}},1900);
  sync()
 },
 stop(){clearInterval(tick);revision++;close(active,'','ended');uid=null;client=null},
 receive,
 dial(p,video){if(uid&&p&&p.id!==uid&&!active)connect(panel(p,video,false,crypto.randomUUID()))},
 choose(p){if(!uid||!p||active)return;const d=popup('Позвонить','<div class="send-options"><button data-audio>'+phone+'Аудиозвонок</button><button data-video>'+cam+'Видеозвонок</button></div>');
 for(const b of d.querySelectorAll('.send-options button'))b.onclick=()=>{d.close();this.dial(p,b.hasAttribute('data-video'))}},
 icon:phone
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
window.addEventListener('pagehide',()=>close(active,'','ended'));
