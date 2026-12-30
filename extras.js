import {flow} from './flow.js?v=180';
const defaultPrefs={sound:true,vibrate:true,popups:true,preview:true};
export function notificationPrefs(){
 try{return {...defaultPrefs,...JSON.parse(localStorage.getItem('nex.notifications.v1')||'{}')}}catch{return {...defaultPrefs}}
}
export function saveNotificationPrefs(p){try{localStorage.setItem('nex.notifications.v1',JSON.stringify(p));navigator.serviceWorker?.controller?.postMessage({type:'preferences',vibrate:p.vibrate,sound:p.sound})}catch{}}
// Idle browsing and silent video previews should coexist with music on the device.
try{if(navigator.audioSession?.type==='auto')navigator.audioSession.type='ambient'}catch{}
let context,primed=false;
export function unlockSound(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!context||context.state==='closed'){context=new AC();primed=false}
  if(context.state!=='running')context.resume().catch(()=>{});
  if(!primed){
   const buffer=context.createBuffer(1,1,context.sampleRate),source=context.createBufferSource();
   source.buffer=buffer;source.connect(context.destination);source.start(0);
   primed=context.state==='running'
  }
  return context
 }catch{}
}
let releaseTimer;
export function endCallAudio(){
 clearTimeout(releaseTimer);
 const prev=context;context=null;primed=false;
 if(prev&&prev.state!=='closed')prev.close().catch(()=>{})
}
function releaseSound(){
 clearTimeout(releaseTimer);
 releaseTimer=setTimeout(()=>{
  if(!document.querySelector('.in-call[open]')&&context?.state==='running')context.suspend().catch(()=>{})
 },650)
}
export async function playTone(inside=false,tone=0){
 const prefs=notificationPrefs();
 if(prefs.vibrate&&!document.hidden)try{navigator.vibrate?.(inside?[28]:[70,50,90])}catch{}
 if(!flow.volume||!prefs.sound||inside&&!flow.sounds)return false;
 try{
  unlockSound();releaseSound();const ac=context;if(!ac)return false;
  if(ac.state!=='running')await Promise.race([ac.resume(),new Promise(done=>setTimeout(done,500))]);
  if(ac.state!=='running')return false;
  const now=ac.currentTime+.012;
  for(const [i,f] of ([[0],[890],[780,1030],[392,494]][tone||0]?.[0]?[[],[890],[780,1030],[392,494]][tone]:inside?[587.33]:[659.25,880]).entries()){
   const osc=ac.createOscillator(),gain=ac.createGain(),t=now+.085*i;
   osc.type='sine';osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*.985,t+.2);
   gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime((inside?.064:.12)*(flow.volume/62),t+.009);
   gain.gain.exponentialRampToValueAtTime(.001,t+(inside?.16:.33));osc.connect(gain);gain.connect(ac.destination);osc.start(t);osc.stop(t+.38)
  }return true
 }catch{return false}
}
let noticeTimer;
export function notice(title,body,action=null,{quiet=false,kind='message'}={}){
 const el=document.querySelector('#nex-notice');if(!el)return;el.dataset.kind=kind;el.querySelector('.nx-quick')?.remove();delete el.dataset.target;
 const name=el.querySelector('.notice-name'),text=el.querySelector('.notice-text'),avatar=el.querySelector('.notice-avatar'),main=el.querySelector('.notice-main');
 name.textContent=title;text.textContent=body;avatar.textContent=String(title||'N').trim().slice(0,1).toUpperCase();
 main.onclick=()=>{el.hidden=true;action?.()};el.querySelector('.notice-close').onclick=()=>{el.hidden=true};
 clearTimeout(noticeTimer);el.hidden=false;noticeTimer=setTimeout(()=>{el.hidden=true},5500);
 if(!quiet)playTone();
}
export function incoming(title,body,action,tone=0,reply,target){
 const p=notificationPrefs();playTone(false,tone);
 if(!p.popups)return;
 const el=document.querySelector('#nex-notice');
 const count=el&&!el.hidden&&el.dataset.target===target?Number(el.dataset.count||1)+1:1;
 notice(title+(count>1?' · '+count:''),p.preview?body:'Новое сообщение',action,{quiet:true});
 if(!el)return;el.dataset.target=target;el.dataset.count=count;
 if(reply){const b=document.createElement('button');b.textContent='Ответить';b.className='nx-quick';b.onclick=()=>{el.hidden=true;reply()};el.append(b)}
}
export function pushSupported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
export async function activeSubscription(){if(!pushSupported())return null;const reg=await navigator.serviceWorker.getRegistration();return reg?.pushManager.getSubscription()||null}
function base64URLToBytes(str){return Uint8Array.from(atob(str.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-str.length%4)%4)),c=>c.charCodeAt(0))}
export async function enablePush(call,prefs){
 if(!pushSupported())throw Error('Добавьте NEX на главный экран iPhone через Safari, затем откройте его с иконки.');
 const permission=await Notification.requestPermission();
 if(permission!=='granted')throw Error('Разрешение не предоставлено. Проверьте настройки уведомлений устройства.');
 const {publicKey}=await call('key');const reg=await navigator.serviceWorker.ready;
 let s=await reg.pushManager.getSubscription();
 if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64URLToBytes(publicKey)});
 await call('subscribe',{subscription:s.toJSON(),preview:prefs.preview});return true;
}
export async function disablePush(call){
 const s=await activeSubscription();if(!s)return;
 try{await call('unsubscribe',{endpoint:s.endpoint})}finally{await s.unsubscribe()}
}
export async function syncPushPrefs(call,prefs){
 const s=await activeSubscription();if(s)await call('subscribe',{subscription:s.toJSON(),preview:prefs.preview});
}
export function randomHex(n){return Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function qrImage(value){
 const lib=await import('./vendor/qr.js?v=180');
 const q=lib.default||lib;
 return q.toDataURL(value,{width:240,margin:2,errorCorrectionLevel:'M',color:{dark:'#111827',light:'#ffffff'}});
}
