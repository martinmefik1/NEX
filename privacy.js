import {popup,line} from './pulse.js?v=161';
import {hint} from './capture.js?v=161';

const key='nex.local.pin.1';
const read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
const field=(name,title)=>'<label>'+title+'<input class="pulse-search" type="password" inputmode="numeric" name="'+name+'" autocomplete="off" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></label>';
async function digest(code,salt){
 const c=crypto.subtle;
 const material=await c.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);
 const value=await c.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt),iterations:600000},material,256);
 return btoa(String.fromCharCode(...new Uint8Array(value)))
}
async function check(pin){
 const record=read();if(!record)return false;
 if(record.wait>Date.now())throw Error('Повторите через '+Math.ceil((record.wait-Date.now())/1000)+' с');
 const ok=await digest(pin,record.salt)===record.hash;
 if(read()?.hash!==record.hash)return false;
 record.fail=ok?0:(record.fail||0)+1;
 record.wait=record.fail>=5?Date.now()+Math.min(300000,30000*2**(record.fail-5)):0;
 localStorage.setItem(key,JSON.stringify(record));return ok
}
function protectPush(value){
 navigator.serviceWorker?.ready.then(reg=>reg.active?.postMessage({type:'privacy',value})).catch(()=>{})
}
let shield,away;
export const locked=()=>!!shield;
export function lock(){
 if(!read()||shield||document.querySelector('.in-call[open]'))return;
 const d=shield=document.createElement('dialog');
 d.id='local-lock';d.setAttribute('aria-label','Разблокировать NEX');
 d.innerHTML='<form class="nx-fields">'+line('shield')+'<strong>NEX</strong>'+field('pin','Код-пароль приложения')+'<span role="alert"></span><button class="form-primary">Разблокировать</button></form>';
 document.documentElement.dataset.locked='true';
 window.dispatchEvent(new Event('nex:locked'));
 document.querySelectorAll('video,audio').forEach(el=>el.pause());
 document.body.append(d);d.showModal();d.oncancel=e=>e.preventDefault();
 d.onsubmit=async e=>{
  e.preventDefault();const input=d.querySelector('input'),error=d.querySelector('[role=alert]');
  if(input.disabled)return;
  input.disabled=true;
  try{
   if(await check(input.value))unlock();
   else error.textContent='Неверный код'
  }catch(err){error.textContent=err.message}finally{input.value='';input.disabled=false;input.focus()}
 }
}
function unlock(){
 shield?.close();shield?.remove();shield=null;delete document.documentElement.dataset.locked
}
export function lockSettings(){
 const exists=!!read();
 const d=popup('Код-пароль','<form class="nx-fields"><p>Блокирует NEX в этом браузере при открытии и через минуту в фоне. Код не шифрует переписку. Если забудете его, потребуется очистить данные сайта и войти снова.</p>'+
 (exists?field('pin','Текущий код'):'')+field('next','Новый код · от 6 до 12 цифр')+field('again','Повторите код')+
 '<span role="alert"></span><button class="form-primary">'+(exists?'Изменить код':'Включить')+'</button>'+
 (exists?'<button name="remove" formnovalidate class="form-alt danger">Отключить код</button><button type="button" class="form-alt">Заблокировать сейчас</button>':'')+'</form>');
 if(exists)d.querySelector('[type=button].form-alt').onclick=()=>{d.close();lock()};
 d.onsubmit=async e=>{
  e.preventDefault();const form=e.target;if(form.busy)return;form.busy=true;
  const f=new FormData(form),remove=e.submitter?.name==='remove';
  try{
   if(exists&&!await check(f.get('pin')))throw Error('Неверный текущий код');
   if(!remove&&f.get('next')!==f.get('again'))throw Error('Коды не совпадают');
   const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)));
   const hash=remove?null:await digest(f.get('next'),salt);
   if(!d.open||shield)return;
   if(remove)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify({salt,hash}));
   protectPush(!remove);d.close();hint(remove?'Код отключён':'Код сохранён на устройстве')
  }catch(err){d.querySelector('[role=alert]').textContent=err.message}finally{form.busy=false}
 }
}
window.addEventListener('storage',e=>{if(e.key===key||!e.key){if(!read())unlock();else if(!e.oldValue||JSON.parse(e.oldValue).hash!==read().hash)lock()}});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){away=Date.now();setTimeout(()=>{if(document.hidden&&Date.now()-away>=60000)lock()},60100)}
 else{if(away&&Date.now()-away>=60000)lock();away=0}
});
if(read()){protectPush(true);lock()}
