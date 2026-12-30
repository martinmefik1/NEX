import {popup,line} from './pulse.js?v=180';
import {hint} from './capture.js?v=180';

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
 if(!shield)return;
 shield.close();shield.remove();shield=null;delete document.documentElement.dataset.locked;
 window.dispatchEvent(new Event('nex:unlocked'))
}
export function lockSettings(){
 const exists=!!read();
 const d=popup('Код-пароль','<form class="nx-fields"><p>Блокирует NEX в этом браузере при открытии и при бездействии. В фоне по умолчанию блокируется через минуту. Интервал можно изменить в проверке безопасности. Код не шифрует переписку. Если забудете его, потребуется очистить данные сайта и войти снова.</p>'+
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
 if(document.hidden){away=Date.now();setTimeout(()=>{if(document.hidden&&Date.now()-away>=(idleTime()||60000))lock()},(idleTime()||60000)+100)}
 else{if(away&&Date.now()-away>=(idleTime()||60000))lock();away=0}
});
if(read()){protectPush(true);lock()}

let lastAction=Date.now(),openFor='';
function idleTime(){try{return Number(localStorage.getItem('nex.idle17')||0)*60000}catch{return 0}}
for(const name of ['pointerdown','keydown','wheel','touchmove'])window.addEventListener(name,()=>lastAction=Date.now(),{passive:true,capture:true});
setInterval(()=>{if(idleTime()&&Date.now()-lastAction>idleTime()&&!shield)lock()},5000);
function cover(){
 const on=document.hidden&&localStorage.getItem('nex.cover17')==='1';
 document.documentElement.classList.toggle('nx-covered',on);
 if(document.hidden&&openFor){openFor='';window.dispatchEvent(new Event('nex:relock-vault'))}
}
document.addEventListener('visibilitychange',cover);
window.addEventListener('nex:locked',()=>{openFor='';window.dispatchEvent(new Event('nex:relock-vault'))});
window.addEventListener('nex:session-reset',()=>openFor='');
const vaultKey=id=>'nex.vault17.'+id;
const vaultData=id=>{try{return JSON.parse(localStorage.getItem(vaultKey(id)))}catch{return null}};
export const hiddenChat=(uid,t)=>uid&&openFor!==uid&&vaultData(uid)?.items?.includes(t);
export function hiddenSettings(id,rows,render){
 const a=vaultData(id);
 const d=popup('Скрытые чаты','<form class="nx-fields"><p>Отдельный код скрывает диалоги на этом устройстве. Сервер хранит их как обычные чаты. Системные уведомления могут показать имя отправителя.</p>'+field('pin',a?'Код скрытых чатов':'Создайте отдельный код')+(a?'':field('again','Повторите код'))+'<button class="form-primary">Продолжить</button><span role="alert"></span></form>');
 d.onsubmit=async e=>{
  e.preventDefault();const f=e.target;if(f.busy)return;f.busy=true;
  const pin=f.elements.pin.value,salt=a?.salt||Array.from(crypto.getRandomValues(new Uint8Array(16)));
  try{
   if(a?.wait>Date.now())throw Error('Повторите позднее');
   const hash=await digest(pin,salt);
   if(a?hash!==a.hash:pin!==f.elements.again.value){
    if(a){a.fail=(a.fail||0)+1;if(a.fail>=5)a.wait=Date.now()+60000;localStorage.setItem(vaultKey(id),JSON.stringify(a))}
    throw Error('Код не совпадает')
   }
   if(!d.open||shield)return;
   const items=new Set(a?.items||[]);
   const save=()=>localStorage.setItem(vaultKey(id),JSON.stringify({salt,hash,items:[...items]}));save();
   f.innerHTML='<p>Выберите, какие чаты скрывать. После открытия они снова скроются при сворачивании NEX.</p><section></section><button type="button" class="form-primary">Показать до сворачивания</button><button type="button" class="form-alt">Скрыть сейчас</button>';
   for(const [t,name] of rows){
    const l=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.checked=items.has(t);l.append(b,' '+name);l.className='setting-row';f.querySelector('section').append(l);
    b.onchange=()=>{if(b.checked)items.add(t);else items.delete(t);save();render()}
   }
   for(const b of f.querySelectorAll('button'))b.onclick=()=>{openFor=b.classList.contains('form-primary')?id:'';render();d.close();window.dispatchEvent(new Event('nex:close-settings'))}
  }catch(err){f.querySelector('span').textContent=err.message}finally{f.busy=false}
 }
}
export async function security17(sessions,sb){
 const d=popup('Проверка безопасности','<div class="nx-fields"><p id="nx-report">Проверяем…</p><button class="form-alt">Настроить код-пароль</button><label>Блокировка при бездействии<select>'+[0,1,2,5,10,15,30].map(m=>'<option value="'+m+'">'+(m?m+' мин':'Отключена')+'</option>').join('')+'</select></label><small>Для блокировки нужен код приложения.</small><label><input type="checkbox"> Скрывать содержимое при сворачивании</label><h3>Неудачные входы в этом браузере</h3><section></section></div>');
 d.querySelector('.form-alt').onclick=lockSettings;
 const input=d.querySelector('input'),s=d.querySelector('select');
 s.value=idleTime()/60000;s.onchange=()=>{localStorage.setItem('nex.idle17',s.value);if(+s.value&&!read())lockSettings()};
 input.checked=localStorage.getItem('nex.cover17')==='1';input.onchange=()=>localStorage.setItem('nex.cover17',input.checked?'1':'0');
 const history=JSON.parse(localStorage.getItem('nex.failed17')||'[]');d.querySelector('section').textContent=history.map(t=>new Date(t).toLocaleString('ru-RU')).join('\n')||'Попыток не зафиксировано';
 const access=await sb.rpc('nex_access',{action:'status'});
 if(!access.error&&d.open){
  const b=document.createElement('button');b.className='form-alt';b.textContent=access.data?.enabled?'Отключить подтверждение входов':'Подтверждать вход с другого устройства';
  d.querySelector('.nx-fields p').after(b);
  b.onclick=async()=>{
   if(access.data?.enabled){
    if(!confirm('Снять требование подтверждать вход с другого устройства?'))return;
    const r=await sb.rpc('nex_access',{action:'disable'});if(r.error)return hint('Не удалось изменить настройку');d.close();hint('Подтверждение выключено');return
   }
   const code=crypto.randomUUID();
   const gate=popup('Подтверждение входа','<div class="nx-fields"><p>Только это устройство сохранит доступ сразу. Другие сеансы придётся одобрить в разделе «Устройства». Сохраните резервный ключ вне NEX. Без ключа и доверенного устройства можно потерять доступ к чатам.</p><code style="overflow-wrap:anywhere">'+code+'</code><button class="form-alt">Скопировать ключ</button><label><input type="checkbox"> Я сохранил ключ</label><button class="form-primary" disabled>Включить подтверждение</button></div>');
   const ok=gate.querySelector('.form-primary');gate.querySelector('input').onchange=e=>ok.disabled=!e.target.checked;
   gate.querySelector('.form-alt').onclick=()=>navigator.clipboard.writeText(code).then(()=>hint('Ключ скопирован')).catch(()=>hint('Скопируйте ключ вручную'));
   ok.onclick=async()=>{
    ok.disabled=true;const r=await sb.rpc('nex_access',{action:'enable',backup:code});
    if(r.error){hint('Не удалось включить подтверждение');ok.disabled=false;return}
    gate.close();d.close();hint('Подтверждение включено')
   }
  }
 }
 const factors=await sb.auth.mfa.listFactors().catch(()=>null);
 d.querySelector('#nx-report').textContent=[read()?'Код приложения активен.':'Включите код приложения.',factors?.data?.totp?.length?'2FA подключена.':'Проверьте 2FA в настройках пароля.',sessions.some(x=>!x.here&&!x.confirmed)?'Проверьте новые входы в разделе устройств.':'Периодически проверяйте список устройств.'].join(' ')
}
