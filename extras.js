const defaultPrefs={sound:true,popups:true,preview:true};
export function notificationPrefs(){
 try{return {...defaultPrefs,...JSON.parse(localStorage.getItem('nex.notifications.v1')||'{}')}}catch{return {...defaultPrefs}}
}
export function saveNotificationPrefs(p){try{localStorage.setItem('nex.notifications.v1',JSON.stringify(p))}catch{}}
let context=null;
function unlockSound(){
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;context ||=new Audio();if(context.state==='suspended')context.resume().catch(()=>{})}catch{}
}
document.addEventListener('pointerdown',unlockSound,{passive:true});document.addEventListener('keydown',unlockSound,{passive:true});
export function playTone(inside=false){
 if(!notificationPrefs().sound)return;
 try{
  if(!context||context.state!=='running')return;
  const t=context.currentTime;
  (inside===true?[490]:[660,880]).forEach((freq,i)=>{const osc=context.createOscillator(),gain=context.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(0,t+i*.09);gain.gain.linearRampToValueAtTime(inside===true?.036:.075,t+i*.09+.025);gain.gain.exponentialRampToValueAtTime(.001,t+i*.09+.22);osc.connect(gain);gain.connect(context.destination);osc.start(t+i*.09);osc.stop(t+i*.09+.25)});
 }catch{}
}
let noticeTimer;
export function notice(title,body,action=null,{quiet=false}={}){
 const el=document.querySelector('#nex-notice');if(!el)return;
 const name=el.querySelector('.notice-name'),text=el.querySelector('.notice-text'),avatar=el.querySelector('.notice-avatar'),main=el.querySelector('.notice-main');
 name.textContent=title;text.textContent=body;avatar.textContent=String(title||'N').trim().slice(0,1).toUpperCase();
 main.onclick=()=>{el.hidden=true;action?.()};el.querySelector('.notice-close').onclick=()=>{el.hidden=true};
 clearTimeout(noticeTimer);el.hidden=false;noticeTimer=setTimeout(()=>{el.hidden=true},5500);
 if(!quiet)playTone();
}
export function incoming(title,body,action){
 const p=notificationPrefs();if(p.popups)notice(title,p.preview?body:'Новое сообщение',action);
 else playTone();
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
 const lib=await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');
 const q=lib.default||lib;
 return q.toDataURL(value,{width:240,margin:2,errorCorrectionLevel:'M',color:{dark:'#111827',light:'#ffffff'}});
}
