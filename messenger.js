import {packs,poses,stickerLabel,stickerArt,renderSticker,isSticker} from './stickers.js?v=92';
import {badge} from './identity.js?v=92';
import {posts,replacePosts} from './news.js?v=92';
import {notificationPrefs,saveNotificationPrefs,notice,incoming,playTone,activeSubscription,pushSupported,enablePush,disablePush,syncPushPrefs,randomHex,qrImage} from './extras.js?v=92';

const $=s=>document.querySelector(s), root=$('#app'), gate=$('#gate'), dialog=$('#account-dialog');
const URL_BASE='https://gngipfezkloewlwmpqer.supabase.co', KEY='sb_publishable_1PG7y_l63ZoGZD56wIkd7g_63V-E0uJ';
const REDIRECT='https://martinmefik1.github.io/NEX/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sb,user=null,profile=null,peer=null,chats=[],channel=null,generation=0,busy=false,refreshing=false,lastRender='',unlocked=false,found=null,mfaFactor=null,enrollment=null,recovering=false;
const columns='id,username,display_name,is_official,bio,status_text,profile_color,avatar_url';
const handheld=()=>matchMedia('(max-width:700px)').matches||/iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent);
const safeAvatar=p=>/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p?.avatar_url||'')?p.avatar_url:'';
const avatarColor=p=>['violet','blue','teal','rose','amber','slate'].includes(p?.profile_color)?p.profile_color:'violet';
const avatarInner=p=>safeAvatar(p)?'<img alt="" src="'+esc(safeAvatar(p))+'">':esc(initials(p?.display_name));
const avatar=(p,cls='')=>'<span class="person-avatar '+cls+'" data-profile-color="'+avatarColor(p)+'">'+avatarInner(p)+'</span>';
const verified=p=>p?.is_official===true?badge('Официальный аккаунт NEX'):'';
const initials=n=>String(n||'?').trim().slice(0,1).toUpperCase();
const profileView=p=>'<div class="profile-hero" data-profile-color="'+avatarColor(p)+'">'+avatar(p,'profile-avatar')+'<h3 class="profile-name">'+esc(p.display_name)+verified(p)+'</h3><p>@'+esc(p.username)+'</p>'+(p.status_text?'<span class="profile-status">'+esc(p.status_text)+'</span>':'')+(p.is_official?'<div class="official-caption">Официальный аккаунт NEX</div>':'')+'</div>'+(p.bio?'<div class="profile-detail"><small>О себе</small><p>'+esc(p.bio)+'</p></div>':'');
const clock=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
const normalize=v=>String(v||'').trim().replace(/^@/,'').toLowerCase();
const validName=v=>/^[a-z0-9_]{3,24}$/.test(v)&&!['nex','nex_official','admin','support','nex_support'].includes(v);
function errText(e){
 const m=String(e?.message||''),code=e?.code||'';
 if(code==='bad_photo')return 'Не удалось обработать фото. Проверьте формат и размер файла.';if(code==='bad_members')return 'Укажите до 30 корректных @ID.';if(code==='missing_members')return 'Не найдены: '+m;if(code==='phone_conflict')return 'Этот номер уже связан с другим аккаунтом.';if(/sms|phone_provider|phone.*disabled/i.test(m+' '+code))return 'SMS-подтверждение пока не настроено на сервере NEX.';
 if(code==='invalid_password')return 'Неверный пароль.';if(code==='invalid_code')return 'Код неверный или уже использован.';if(code==='rate')return 'Слишком много попыток. Попробуйте позже.';if(code==='expired')return 'Срок действия QR-кода истёк.';if(code==='reset_failed')return 'Не удалось изменить пароль. Используйте другой код или обратитесь в поддержку.';
 if(code==='email_address_invalid')return 'Сервис не принимает этот адрес электронной почты. Проверьте его и попробуйте другой.';
 if(code==='signup_disabled')return 'Регистрация сейчас отключена на сервере.';
 if(code==='23505')return 'Этот @ID уже занят. Выберите другой.';
 if(code==='unexpected_failure'&&/database/i.test(m)||/database error saving new user/i.test(m))return 'Не удалось создать профиль. Возможно, @ID уже занят. Попробуйте другой.';
 if(code==='user_already_exists'||/already registered|already exists/i.test(m))return 'Аккаунт с этой почтой уже существует. Войдите в него.';
 if(/invalid login|invalid_credentials/i.test(m+' '+code))return 'Неверная почта или пароль.';
 if(/email not confirmed/i.test(m))return 'Эта почта ещё не подтверждена.';
 if(/rate limit|too many|over_email_send_rate_limit/i.test(m+' '+code))return 'Слишком много попыток. Попробуйте позже.';
 if(/invalid.*(code|totp|otp)|verification failed|mfa_verification_failed/i.test(m+' '+code))return 'Неверный код. Введите новый шестизначный код из приложения.';
 if(/mfa.*disabled|factor.*disabled/i.test(m))return 'Двухфакторная защита пока отключена на сервере.';
 if(/weak.password|password should/i.test(m+' '+code))return 'Выберите более надёжный пароль.';
 if(code==='42501')return 'Доступ не разрешён. Войдите заново и пройдите проверку безопасности.';
 return 'Не удалось выполнить действие. Проверьте подключение и повторите.';
}
function error(t){const el=$('#account-error');if(el)el.textContent=t}
function label(t){$('#connection-label').textContent=t}
function setAccess(allowed){
 unlocked=allowed;
 root.hidden=!allowed;root.inert=!allowed;
 gate.hidden=allowed;
 if(!allowed){
   for(const k of ['profileName','profileId','profileAvatar','profileColor','profileOfficial','officialPublisher'])delete root.dataset[k];
   $('#nex-notice').hidden=true;photoCache.clear();replacePosts([]);officialSnapshot='';officialReady=false;officialRevision++;window.dispatchEvent(new CustomEvent('nex:channel-update',{detail:{state:'loading'}}));
   if(dialog.open)dialog.close();
   $('#account-content').textContent='';
   if($('#dialog').open)$('#dialog').close();
   window.dispatchEvent(new Event('nex:close-settings'));
   root.classList.remove('in-chat','dm-mode');
 }
}
function modal(title,body){
 stopScanner();
 if(unlocked){dialog.dataset.screen=title==='Мой профиль'||title==='Редактировать профиль'?'profile':'detail';dialog.dataset.locked=String(!!issuedCodes||!!enrollment)}
 if(!unlocked){
   $('#gate-content').innerHTML='<div class="gate-heading"><h1>'+esc(title)+'</h1></div>'+body;
   return;
 }
 if($('#dialog').open)$('#dialog').close();
 const side=$('.sidebar'),inside=side.classList.contains('preferences')&&/^(Мой профиль|Редактировать профиль|Безопасность|Устройства|Сканер NEX|Код принят|Не удалось подключиться|Уведомления и звуки|Коды восстановления|Новые коды восстановления|Изменить пароль|Настройка 2FA|Удалить приложение[?])$/.test(title);
 const parent=inside?side:document.body;
 if(dialog.parentElement!==parent){if(dialog.open)dialog.close();parent.append(dialog)}
 const parents={'Создать группу':'find','Создать канал':'find','Сканер NEX':'devices','Код принят':'devices','Не удалось подключиться':'devices','Коды восстановления':'security','Новые коды восстановления':'recovery-codes','Изменить пароль':'security','Удалить приложение?':'security'};
 const previous=parents[title]||'';
 const back=(previous||inside)&&!issuedCodes&&!enrollment?'<button type="button" class="icon-btn" '+(previous?'data-nex="'+previous+'"':'data-action="settings"')+' aria-label="Назад"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button>':'';
 dialog.scrollTop=0;$('#account-content').innerHTML='<div class="modal-head">'+back+'<h2>'+esc(title)+'</h2><button class="icon-btn" data-nex="close" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>'+body;
 if(!dialog.open){if(inside)dialog.show();else dialog.showModal()}
}
const field=(label,name,type,extra='')=>'<label class="form-field">'+label+'<input name="'+name+'" type="'+type+'" '+extra+' required></label>';
const submit=t=>'<button class="form-primary" type="submit">'+t+'</button><p class="form-error" id="account-error" role="alert"></p>';
const alt=(action,title)=>'<button type="button" class="form-alt" data-nex="'+action+'">'+title+'</button>';
const idField=(v='')=>'<label class="form-field">Уникальный @ID<div class="username-input"><span>@</span><input name="username" type="text" pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="your_id" value="'+esc(v)+'" required></div></label><p class="auth-note">От 3 до 24 символов: латинские буквы, цифры и _ . Другие пользователи смогут найти вас по этому ID.</p>';
const codeField=()=>field('Код подтверждения','code','text','inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000"');
const authEmail='autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@example.com"';
function welcome(){
 if(!prepared)prepareQR();
 modal('Добро пожаловать в NEX','<p class="gate-copy">Создайте аккаунт, чтобы найти друзей и начать общаться.</p><button class="form-primary" data-nex="signup">Зарегистрироваться</button><button class="secondary-primary" data-nex="login">Войти</button>'+(handheld()?'':alt('qr','Вход по QR-коду')));
 $('#gate-content').insertAdjacentHTML('afterbegin','<button type="button" class="welcome-pal" aria-label="Поздороваться с Никсом">'+stickerArt(0,0,true)+'</button>');
 const pal=$('.welcome-pal');
 pal.addEventListener('click',()=>{
  pal.classList.remove('happy');void pal.offsetWidth;pal.classList.add('happy');
  clearTimeout(pal.timer);pal.timer=setTimeout(()=>pal.classList.remove('happy'),1150);
 });
}
$('#gate-content').addEventListener('pointermove',e=>{
 const pal=$('.welcome-pal');
 if(!pal||e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const r=pal.getBoundingClientRect();
 const x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/130));
 const y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/110));
 pal.style.setProperty('--look',x*5+'px '+y*3+'px');
 pal.style.setProperty('--lean',x*6+'deg');
});
$('#gate-content').addEventListener('pointerleave',()=>{
 const pal=$('.welcome-pal');
 if(pal){pal.style.removeProperty('--look');pal.style.removeProperty('--lean')}
}); 

function auth(mode='login',prefill=''){qrRun++;
 if(!sb){modal('Нет подключения','<p class="gate-copy">Не удалось подключиться к сервису авторизации.</p><button class="form-primary" data-nex="retry">Повторить</button>');return;}
 if(mode==='signup')modal('Создать аккаунт','<p class="gate-copy">Ваш профиль и переписки будут доступны после регистрации.</p><form id="nex-signup">'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" placeholder="Как вас зовут"')+idField()+field('Электронная почта','email','email',authEmail)+field('Пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Зарегистрироваться')+'</form>'+alt('login','Уже есть аккаунт? Войти'));
 else if(mode==='reset')modal('Восстановление пароля','<form id="nex-reset">'+field('Электронная почта','email','email',authEmail)+submit('Отправить ссылку')+'</form>'+alt('login','Вернуться ко входу'));
 else modal('Войти в NEX','<p class="gate-copy">Введите почту и пароль своего аккаунта.</p><form id="nex-login">'+field('Электронная почта','email','email',authEmail+' value="'+esc(prefill)+'"')+field('Пароль','password','password','autocomplete="current-password"')+submit('Войти')+'</form>'+alt('signup','Создать аккаунт')+alt('recover','Забыли пароль?')+(handheld()?'':alt('qr','Вход по QR-коду')));
}
const statuses=['На связи','На работе','За рулём','На учёбе','В наушниках','Отвечу позже','Не беспокоить','В отпуске','Без статуса'];
function profileForm(edit=false){
 modal(edit?'Редактировать профиль':'Завершите регистрацию','<form id="nex-profile"><div class="profile-editor">'+avatar(profile,'profile-avatar')+'<label class="photo-pick">Выбрать фото<input type="file" id="avatar-file" name="avatar_file" accept="image/*"></label><label class="profile-remove"><input type="checkbox" name="remove_avatar"> Удалить фото</label></div>'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" value="'+esc(profile?.display_name||'')+'"')+idField(profile?.username||'')+'<label class="form-field">Статус<input name="status_text" maxlength="60" placeholder="Например: На связи" value="'+esc(profile?.status_text||'')+'"></label><div class="status-picks">'+statuses.map(t=>'<button type="button" data-nex="pick-status" data-value="'+esc(t==='Без статуса'?'':t)+'">'+esc(t)+'</button>').join('')+'</div><label class="form-field">О себе<textarea name="bio" maxlength="180" rows="3" placeholder="Расскажите о себе">'+esc(profile?.bio||'')+'</textarea></label><div class="form-field">Цвет профиля<div class="profile-colors">'+['violet','blue','teal','rose','amber','slate'].map(c=>'<label class="color-pick" data-profile-color="'+c+'"><input type="radio" name="profile_color" value="'+c+'" '+(avatarColor(profile)===c?'checked':'')+'><span></span></label>').join('')+'</div></div>'+submit('Сохранить профиль')+'</form>'+(!edit?alt('logout','Выйти из аккаунта'):''));
}
async function encodeAvatar(file){
 if(!file?.size||file.size>15000000||!file.type.startsWith('image/'))throw {code:'bad_photo'};
 const url=window.URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=224;
 const ctx=canvas.getContext('2d');const side=Math.min(img.naturalWidth,img.naturalHeight);ctx.fillStyle='#fff';ctx.fillRect(0,0,224,224);ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,224,224);
 let data=canvas.toDataURL('image/jpeg',.78);if(data.length>70000)data=canvas.toDataURL('image/jpeg',.48);
 if(data.length>70000)throw {code:'bad_photo'};return data;
 }finally{window.URL.revokeObjectURL(url)}
}
function account(){
 if(!unlocked)return;
 modal('Мой профиль',profileView(profile)+'<div class="own-email"><span>Электронная почта</span><strong>'+esc(user?.email||'')+'</strong></div>'+'<button class="setting-row" data-nex="edit-profile">Редактировать профиль <span>›</span></button><button class="setting-row" data-nex="copy-id">Скопировать @ID <span>›</span></button><p class="form-error" id="account-error" role="status"></p>');
}
function find(){
 if(!unlocked)return;
 modal('Новый чат','<div class="create-options">'+[['create-group','Новая группа','<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 1 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6"/>'],['create-channel','Новый канал','<path d="M3 10v4h5l11 5V5L8 10H3Zm5 0v4m-3 0 2 6h3l-2-6m14-4v4"/>']].map(([key,title,path])=>'<button type="button" class="setting-row" data-nex="'+key+'"><span class="create-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg></span><strong>'+title+'</strong><span>›</span></button>').join('')+'</div>');
}
let directory=new Map(),searchTimer,searchSeq=0;
function searchPeople(){
 const input=$('#chat-search'),out=$('#people-results'),seq=++searchSeq,g=generation;
 clearTimeout(searchTimer);directory.clear();out.replaceChildren();
 const q=normalize(input.value);
 if(!unlocked||!q||q.length>60||!/^[\p{L}\p{N}_ .-]+$/u.test(q))return;
 searchTimer=setTimeout(async()=>{
  const pattern=q.replaceAll('_','\\_');
  const lookup=(key,term)=>sb.from('nex_profiles').select(columns).ilike(key,term).neq('id',user.id).order('username').limit(12);
  try{
   const responses=await Promise.all([lookup('username',pattern+'%'),lookup('display_name','%'+pattern+'%')]);
   if(seq!==searchSeq||g!==generation||!unlocked)return;
   for(const r of responses){if(r.error)throw r.error;for(const p of r.data)directory.set(p.id,p)}
   out.innerHTML=directory.size?'<h3>Люди</h3>'+[...directory.values()].slice(0,12).map(p=>'<button type="button" class="search-result" data-nex="directory" data-id="'+esc(p.id)+'">'+avatar(p)+'<span><strong>'+esc(p.display_name)+verified(p)+'</strong><small>@'+esc(p.username)+'</small></span></button>').join(''):'';
   renderChats();
  }catch{if(g===generation&&seq===searchSeq)out.textContent='Не удалось найти людей. Попробуйте ещё раз.'}
 },180)
}
async function security(){
 if(!unlocked)return;
 modal('Безопасность','<p class="auth-note">Загрузка настроек безопасности…</p>');
 try{
   const r=await sb.auth.mfa.listFactors();if(r.error)throw r.error;
   if(!unlocked||!dialog.open)return;
   const factors=r.data.totp.filter(f=>f.status==='verified');
   modal('Безопасность','<div class="security-status"><span class="security-dot '+(factors.length?'enabled':'')+'"></span><div><strong>Двухфакторная аутентификация</strong><small>'+(factors.length?'Включена — код нужен при входе':'Выключена')+'</small></div></div><p class="auth-note">Используйте Google Authenticator, Microsoft Authenticator или приложение «Пароли» на iPhone. Код меняется каждые 30 секунд.</p>'+factors.map(f=>'<div class="factor-row"><span>'+esc(f.friendly_name||'Authenticator')+'</span><button type="button" class="danger" data-nex="remove-factor" data-id="'+esc(f.id)+'">Удалить</button></div>').join('')+'<button class="form-primary" data-nex="enroll">'+(factors.length?'Добавить резервное приложение':'Подключить 2FA')+'</button><p class="auth-note">Добавьте резервный способ до потери доступа к основному приложению. Не передавайте код настройки другим людям.</p><button class="setting-row" data-nex="recovery-codes">Коды восстановления <span>›</span></button><button class="setting-row" data-nex="change-password">Изменить пароль <span>›</span></button><button class="setting-row" data-nex="account">Мой профиль <span>›</span></button><p class="form-error" id="account-error" role="alert"></p>');
 }catch(e){modal('Безопасность','<p class="form-error">'+esc(errText(e))+'</p>'+alt('security','Повторить'));}
}
async function enroll(){
 if(!unlocked)return;
 const list=await sb.auth.mfa.listFactors();if(list.error)throw list.error;
 // Remove only this user's abandoned, still unverified TOTP setups.
 for(const factor of list.data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){
   const r=await sb.auth.mfa.unenroll({factorId:factor.id});if(r.error)throw r.error;
 }
 const r=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'NEX '+new Date().toLocaleString('ru-RU')});
 if(r.error)throw r.error;
 enrollment=r.data;
 if(!unlocked)return;
 modal('Настройка 2FA','<p class="auth-note">Отсканируйте QR-код в Authenticator или добавьте ключ вручную в приложение «Пароли» → ваша запись NEX → настроить код проверки.</p><div class="mfa-qr"><img id="totp-qr" alt="QR-код настройки второго фактора"></div><label class="form-field">Ключ настройки<input id="totp-secret" type="text" readonly value="'+esc(enrollment.totp.secret)+'"></label><button class="secondary-primary" data-nex="copy-secret">Скопировать ключ</button><p class="auth-note">Сохраните приложение с кодами, затем введите текущий код ниже.</p><form id="nex-enroll">'+codeField()+submit('Включить защиту')+'</form>'+alt('cancel-enroll','Отмена'));
 const qr=enrollment.totp.qr_code;
 if(typeof qr==='string'&&qr.startsWith('data:image/'))$('#totp-qr').src=qr;
 else if(typeof qr==='string'&&qr.trim().startsWith('<svg'))$('#totp-qr').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr);
 else $('.mfa-qr').hidden=true;
}
function mfaPrompt(factors){
 mfaFactor=factors[0]?.id||null;
 modal('Двухфакторная проверка','<p class="gate-copy">Введите шестизначный код из Authenticator или приложения «Пароли» Apple.</p><form id="nex-mfa">'+(factors.length>1?'<label class="form-field">Приложение<select name="factor">'+factors.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.friendly_name||'Authenticator')+'</option>').join('')+'</select></label>':'')+codeField()+submit('Подтвердить вход')+'</form>'+alt('logout','Выйти'));
}
function passwordForm(){
 modal('Изменить пароль','<form id="nex-new-password">'+field('Новый пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Сохранить пароль')+'</form>'+(!unlocked?alt('logout','Выйти'):''));
}
let previousDM='',previousRooms='';
const preview=m=>!m?'':!m.media&&isSticker(m.body)?'Стикер':m.media==='voice'?'Голосовое сообщение':m.media==='photo'?'Фотография':m.media==='file'?'Файл · '+m.body:m.body;
const thread=()=>peer?{k:'dm',t:peer.id}:activeRoom?{k:'room',t:activeRoom.id}:null;
const current=c=>!!c&&c.k===thread()?.k&&c.t===thread()?.t;
const watching=c=>current(c)&&document.visibilityState==='visible'&&root.classList.contains('dm-mode')&&!dialog.open&&!$('#dialog').open;
function renderChats(){
 const q=$('#chat-search').value.trim().toLowerCase(),folder=document.querySelector('.folder.active')?.dataset.action||'all';
 const rows=folder!=='all'?[]:chats.map(({person:p,last:m})=>({id:p.id,title:p.display_name,by:p.username,photo:avatar(p),badge:verified(p),m,time:m.created_at,action:'peer'}));
 for(const r of rooms){
  if(folder!=='all'&&folder!==r.kind+'s')continue;
  const m=roomLast.get(r.id);
  rows.push({id:r.id,title:r.title,by:'',photo:'<span class="person-avatar '+(r.kind==='channel'?'channel-avatar':'group-avatar')+'">'+esc(initials(r.title))+'</span>',badge:'',m,time:m?.created_at||r.created_at,action:'room',fallback:roomLabel(r)});
 }
 const visible=rows.filter(x=>(x.title+' @'+x.by+' '+preview(x.m)).toLowerCase().includes(q)).sort((a,b)=>b.time.localeCompare(a.time));
 const html=visible.map(x=>{
  const selected=thread()?.t===x.id, n=Number(x.m?.unread||0);
  const summary=x.m?(x.m.sender_id===user?.id?'Вы: ':'')+preview(x.m):x.fallback;
  return '<button class="chat-row real-chat '+(selected?'selected':'')+'" data-nex="'+x.action+'" data-id="'+esc(x.id)+'">'+x.photo+'<span class="chat-copy"><span class="chat-top"><span class="channel-name">'+esc(x.title)+x.badge+'</span><time>'+esc(clock(x.time))+'</time></span><span class="chat-bottom"><span>'+esc(summary)+'</span>'+(n?'<b class="unread" aria-label="Непрочитанных: '+n+'">'+n+'</b>':'')+'</span></span></button>'
 }).join('');
 if(html!==previousDM){$('#real-chats').innerHTML=html;previousDM=html}
 const official=!$('#channel-row').hidden;
 $('.count').textContent=String(visible.length+Number(official));$('#empty-search').hidden=official||visible.length>0||directory.size>0
}

async function refresh(){if(!profile||!user)return;if(refreshing){dmPending=true;return}refreshing=true;const g=generation,u=user.id;try{const {data,error:e}=await sb.from('nex_dm_inbox').select('*').order('created_at',{ascending:false});if(e)throw e;if(g!==generation)return;const map=new Map();for(const m of data){const id=m.sender_id===u?m.recipient_id:m.sender_id;if(!map.has(id))map.set(id,m)}const ids=[...map.keys()];let people=[];if(ids.length){const r=await sb.from('nex_profiles').select(columns).in('id',ids);if(r.error)throw r.error;people=r.data}if(g!==generation)return;const byId=new Map(people.map(p=>[p.id,p]));
if(peer&&byId.has(peer.id)){
 const next=byId.get(peer.id);
 if(JSON.stringify(next)!==JSON.stringify(peer)){
 peer=next;$('#peer-avatar').innerHTML=avatarInner(peer);$('#peer-avatar').dataset.profileColor=avatarColor(peer);$('#peer-name').innerHTML=esc(peer.display_name)+verified(peer);$('#peer-username').textContent=peer.is_official?'Официальный аккаунт NEX':peer.status_text||'@'+peer.username}
}
chats=ids.filter(id=>byId.has(id)).map(id=>({person:byId.get(id),last:map.get(id)}));renderChats();if(peer&&root.classList.contains('dm-mode'))await messages();label('Подключено к NEX')}catch(e){if(g===generation)label('Нет связи с сервером')}finally{refreshing=false;if(dmPending){dmPending=false;refresh()}}}

let threadRevision=0,dmPending=false,roomsPending=false;
function mergeThread(html){
 if(html===lastRender)return;
 const box=$('#private-scroll'),list=$('#private-messages'),bottom=box.scrollHeight-box.scrollTop-box.clientHeight<100;
 const template=document.createElement('template');template.innerHTML=html;
 const old=new Map([...list.children].map(n=>[n.dataset.message,n]));
 let current=list.firstElementChild;
 for(const node of [...template.content.children]){
  const match=old.get(node.dataset.message);
  const media=match?.querySelector('.media-slot'),slot=node.querySelector('.media-slot');
  if(media&&slot&&media.dataset.media===slot.dataset.media){
   const oldTime=match.querySelector('time'),newTime=node.querySelector('time');
   if(!oldTime.isEqualNode(newTime))oldTime.replaceWith(newTime);
  }
  const keep=match&&(media&&slot||match.isEqualNode(node))?match:node;
  if(current!==keep)list.insertBefore(keep,current);
  current=keep.nextElementSibling;
 }
 while(current){const next=current.nextElementSibling;current.remove();current=next}
 if(bottom||!lastRender)box.scrollTop=box.scrollHeight;
 lastRender=html;
}
function forgetMessage(id,room){
 if(!id)return;
 const el=[...$('#private-messages').children].find(n=>n.dataset.message===String(id));
 if(el){threadRevision++;el.remove();lastRender=$('#private-messages').innerHTML;room?roomMessages():messages()}
 if(room)refreshRooms();else refresh();
}
const actions={type:'печатает',sticker:'выбирает стикер',file:'отправляет файл',photo:'отправляет фото',voice:'записывает голосовое'};
let visit=null,activity=null,typingTimer,activityTimer,typingSent=0,device,localAction=null;
function statusLine(){
 if(!thread())return;
 const line=$('#peer-username');
 line.classList.toggle('live',!!activity||!!peer&&!!visit?.online);
 if(activity){line.textContent=activity+'…';return}
 if(activeRoom){line.textContent=roomLabel(activeRoom);return}
 if(visit?.online){line.textContent='в сети';return}
 if(!visit?.visited){line.textContent=peer.status_text||'@'+peer.username;return}
 const date=new Date(visit.visited),n=Math.max(0,Math.floor((Date.now()-date)/60000));
 line.textContent='В сети '+(!n?'только что':n<=15?new Intl.RelativeTimeFormat('ru').format(-n,'minute'):date.toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))
}
async function checkVisit(){
 const c=thread();if(!peer||!unlocked)return;
 const r=await sb.rpc('nex_visit',{who:c.t});
 if(current(c)&&!r.error){visit=r.data?.[0];statusLine()}
}
async function pulse(){
 if(!unlocked)return;
 const g=generation;
 const ep=await activeSubscription().then(s=>s?.endpoint||null).catch(()=>null);
 if(g!==generation||!unlocked)return;
 device ||=crypto.randomUUID();
 await sb.rpc('nex_pulse',{dev:device,visible:document.visibilityState==='visible',ep,k:null,t:null,a:null})
}
function signal(a,c=thread()){
 clearTimeout(typingTimer);
 if(!unlocked||!c){localAction=null;return}
 if(!a&&!localAction)return;
 if(a==='type'&&localAction&&localAction!=='type'){typingTimer=setTimeout(()=>{if(current(c))signal(localAction,c)},2800);return}
 const send=localAction!==a||Date.now()-typingSent>1800;
 localAction=a;
 if(send){typingSent=Date.now();sb.rpc('nex_pulse',{dev:null,visible:true,ep:null,...c,a}).then(()=>{})}
 if(a)typingTimer=setTimeout(()=>{if(current(c))signal(a==='type'?null:a,c)},a==='type'?2000:3200);
}
async function showAction(x){
 const c=thread();if(!c||x.actor===user?.id||x.kind!==c.k||(peer?x.actor:x.target)!==c.t)return;
 clearTimeout(activityTimer);activity=actions[x.action]||null;statusLine();
 if(!activity)return;
 activityTimer=setTimeout(()=>{activity=null;statusLine()},5200);
 if(activeRoom){const r=await sb.from('nex_profiles').select('display_name').eq('id',x.actor).maybeSingle();
 if(current(c)&&activity===actions[x.action]&&r.data){activity=r.data.display_name+' '+activity;statusLine()}}
}
$('#message-body').addEventListener('input',e=>signal(e.target.value?'type':null));
document.addEventListener('visibilitychange',()=>{pulse();if(document.hidden)signal(null);else{checkVisit();markVisible()}});
function leaveThread(){
 pin=null;mediaObserver?.disconnect();
 signal(null);clearTimeout(activityTimer);activity=visit=null;cancelVoice();dropFiles();hideMenu();
 $('#pinned-bar').hidden=true;threadRows.clear();readKey='';threadRevision++;
}
let threadRows=new Map(),readKey='',pin=null;
function markVisible(){
 const c=thread(),box=$('#private-scroll');
 if(!watching(c)||box.scrollHeight-box.scrollTop-box.clientHeight>85)return;
 const last=[...threadRows.values()].at(-1);if(!last||last.id===readKey)return;
 readKey=last.id;
 sb.rpc('nex_read',{...c,mid:last.id}).then(r=>{
  if(!current(c))return;
  if(r.error){if(readKey===last.id)readKey='';return}
  const m=peer?chats.find(x=>x.person.id===c.t)?.last:roomLast.get(c.t);
  if(m&&m.created_at<=last.created_at){m.unread=0;renderChats()}
 })
}
$('#private-scroll').addEventListener('scroll',markVisible,{passive:true});
dialog.addEventListener('close',markVisible);
const msgTable=c=>c.k==='room'?'nex_room_messages':'nex_messages';
function narrow(query,c){
 return c.k==='room'?query.eq('room_id',c.t):query.or('and(sender_id.eq.'+user.id+',recipient_id.eq.'+c.t+'),and(sender_id.eq.'+c.t+',recipient_id.eq.'+user.id+')')
}
async function loadThread(){
 const c=thread();if(!c||!unlocked)return;
 const seq=++threadRevision,g=generation;
 const rows=()=>narrow(sb.from(msgTable(c)).select('*'),c);
 const progress=sb.from('nex_reads').select('seen').eq('kind',c.k).eq('target',peer?user.id:c.t);
 const [res,reads,pins]=await Promise.all([
  rows().order('created_at',{ascending:false}).order('id',{ascending:false}).limit(100),
  (peer?progress.eq('reader',c.t):progress.neq('reader',user.id)).order('seen',{ascending:false}).limit(1),
  rows().not('pinned_at','is',null).order('pinned_at',{ascending:false}).limit(1)
 ]);
 if(g!==generation||!current(c)||seq!==threadRevision)return;
 if(res.error){$('#message-status').textContent=errText(res.error);return}
 const people=new Map(),ids=[...new Set(res.data.map(m=>m.sender_id))];
 if(activeRoom&&ids.length){const p=await sb.from('nex_profiles').select('id,display_name,is_official').in('id',ids);for(const x of p.data||[])people.set(x.id,x)}
 if(g!==generation||!current(c)||seq!==threadRevision)return;
 pin=pins.data?.[0];const bar=$('#pinned-bar');bar.hidden=!pin;
 if(pin)bar.innerHTML='<b>Закреплённое сообщение</b><span>'+esc(preview(pin))+'</span>';
 const seen=reads.data?.[0]?.seen;
 threadRows=new Map(res.data.reverse().map(m=>[m.id,m]));
 const html=[...threadRows.values()].map(m=>{
  const own=m.sender_id===user.id,p=people.get(m.sender_id),read=seen&&seen>=m.created_at;
  const mark=own?'<svg class="receipt" aria-label="'+(read?'Прочитано':'Отправлено')+'" viewBox="0 0 24 16" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 8 4 4 10-10'+(read?'M10 10l2 2L22 2':'')+'"/></svg>':'';
  return '<div data-message="'+esc(m.id)+'" class="private-msg '+(own?'out':'')+'"><div tabindex="0" class="private-bubble '+(!m.media&&isSticker(m.body)?'sticker-bubble':'')+'">'+(!own&&activeRoom?.kind==='group'?'<strong class="bubble-sender">'+esc(p?.display_name||'Участник')+verified(p)+'</strong>':'')+(m.media?mediaView(m):renderSticker(m.body)||esc(m.body))+'<time>'+(m.pinned_at?'📌 ':'')+(m.edited_at?'изменено · ':'')+esc(clock(m.created_at))+mark+'</time></div></div>'
 }).join('')||'<div class="empty-search">'+(activeRoom?.kind==='channel'?'Публикаций пока нет':'Начните разговор')+'</div>';
 mergeThread(html);mountFiles();markVisible();
}
function messages(){if(peer)return loadThread()} function roomMessages(){if(activeRoom)return loadThread()}

const mediaKey=(m,c)=>m.sender_id+'/'+c.k+'/'+m.id;
const storage=()=>sb.storage.from('nex-chat');
let files=new Map(),recording=null,uploading=false,requestingMic=false;
function dropFiles(){
 for(const v of files.values())if(v.url)URL.revokeObjectURL(v.url);
 files.clear();
}
function mediaView(m){
 return '<div class="media-slot" data-media="'+m.id+'"><button type="button" class="file-card" data-file="'+m.id+'">'+(m.media==='file'?'↓ '+esc(m.body):'Загрузка…')+'</button></div>'
}
async function fetchFile(m,c){
 const key=mediaKey(m,c);
 if(files.has(key))return files.get(key).task;
 const entry={};files.set(key,entry);
 entry.task=storage().download(key).then(({data,error})=>{
  if(error||!data||files.get(key)!==entry)throw Error('download');
  if(m.media==='photo'&&!/^image\/(jpeg|png|gif|webp|avif)$/i.test(data.type))throw Error('image');
  entry.url=URL.createObjectURL(data);return entry.url
 }).catch(e=>{if(files.get(key)===entry)files.delete(key);throw e});
 return entry.task
}
async function fillSlot(slot,m){
 const c=thread();
 try{
  const url=await fetchFile(m,c);if(!current(c)||!slot.isConnected)return;
  const el=document.createElement(m.media==='voice'?'audio':'img');
  if(m.media==='voice'){el.controls=true;el.preload='metadata'}
  else{el.alt='Фотография';el.dataset.photoOpen=m.id}
  el.src=url;
  el.onerror=()=>{slot.innerHTML='<button data-file="'+m.id+'" class="file-card">↓ Скачать</button>'};
  slot.replaceChildren(el);
 }catch{if(slot.isConnected)slot.innerHTML='<button data-retry="'+m.id+'" class="file-card">Повторить загрузку</button>'}
}
let mediaObserver;
function mountFiles(){
 mediaObserver ||=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const el=entry.target,m=threadRows.get(el.dataset.media);mediaObserver.unobserve(el);
   if(m&&el.isConnected)fillSlot(el,m);
  }
 },{root:$('#private-scroll'),rootMargin:'250px'});
 mediaObserver.disconnect();
 for(const el of document.querySelectorAll('.media-slot')){
  const m=threadRows.get(el.dataset.media);
  if(m&&m.media!=='file'&&!el.querySelector('img,audio,[data-retry]'))mediaObserver.observe(el)
 }
}
async function downloadFile(m){
 const c=thread();
 try{
  const url=await fetchFile(m,c);if(!current(c))return;
  const a=document.createElement('a');a.href=url;a.download=m.media==='file'?m.body.replace(/[\\/\x00-\x1f]/g,'_'):m.media==='voice'?'NEX-voice':'NEX-photo';
  document.body.append(a);a.click();a.remove()
 }catch{$('#message-status').textContent='Не удалось скачать вложение.'}
}
async function upload(file,media,c){
 if(!file||!current(c)||uploading||!unlocked)return;
 const status=$('#message-status'),g=generation;
 if(!file.size||file.size>20971520){status.textContent='Выберите непустой файл до 20 МБ.';return}
 const msg={id:crypto.randomUUID(),media,body:media==='voice'?'Голосовое сообщение':media==='photo'?'Фотография':file.name.trim().slice(0,240)||'Файл',[c.k==='room'?'room_id':'recipient_id']:c.t};
 const path=mediaKey({...msg,sender_id:user.id},c),bucket=storage();
 uploading=true;status.textContent='Отправляем…';signal(media==='voice'?'file':media);
 try{
  const r=await bucket.upload(path,file,{contentType:media==='file'?'application/octet-stream':file.type.split(';')[0],upsert:false});
  if(r.error)throw r.error;
  if(g!==generation)return;
  const result=await sb.from(msgTable(c)).insert(msg);
  if(result.error){if(result.error.code)await bucket.remove([path]);throw result.error}
  if(current(c)){status.textContent='';await loadThread();$('#private-scroll').scrollTop=$('#private-scroll').scrollHeight}
  c.k==='room'?refreshRooms():refresh()
 }catch{if(current(c))status.textContent='Не удалось отправить вложение. Попробуйте ещё раз.'}
 finally{uploading=false;if(current(c))signal(null)}
}
let picking=null;
$('#attach-btn').addEventListener('click',()=>{
 if(recording||uploading)return;
 picking=thread();$('#file-pick').click()
});
$('#file-pick').addEventListener('change',e=>{
 const file=e.target.files[0];e.target.value='';
 if(file)upload(file,/^image\/(jpeg|png|gif|webp|avif)$/i.test(file.type)?'photo':'file',picking)
});
function cancelVoice(send=false){
 const r=recording;if(!r)return;
 recording=null;r.send=send;clearInterval(r.timer);
 if(r.rec.state!=='inactive')r.rec.stop();
 r.stream.getTracks().forEach(t=>t.stop());
 $('#voice-bar').hidden=true;$('#message-form').hidden=false;signal(null)
}
async function startVoice(){
 const c=thread(),g=generation;if(!c||recording||requestingMic||uploading)return;
 let stream;requestingMic=true;
 try{
  if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)throw Error('unsupported');
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!current(c)||g!==generation||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
  const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported(x));
  const rec=new MediaRecorder(stream,mimeType?{mimeType}:{}),parts=[],start=Date.now(),r={rec,stream,send:false};
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  rec.onstop=()=>{
   if(recording===r)cancelVoice();
   if(r.send&&current(c)&&generation===g)upload(new Blob(parts,{type:rec.mimeType||parts[0]?.type||'audio/webm'}),'voice',c)
  };
  rec.onerror=()=>{if(recording===r){cancelVoice();$('#message-status').textContent='Запись прервана.'}};
  rec.start();recording=r;closeStickers();signal('voice');$('#message-status').textContent='';
  $('#message-form').hidden=true;$('#voice-bar').hidden=false;$('#voice-time').textContent='0:00';
  r.timer=setInterval(()=>{
   const n=Math.floor((Date.now()-start)/1000);
   $('#voice-time').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
   if(n>=300){clearInterval(r.timer);rec.pause();$('#voice-time').textContent='5:00 · Лимит';signal(null)}
  },250)
 }catch(e){stream?.getTracks().forEach(t=>t.stop());$('#message-status').textContent=e.message==='unsupported'?'Браузер не поддерживает запись.':'Проверьте доступ к микрофону.'}
 finally{requestingMic=false}
}
$('#mic-btn').addEventListener('click',startVoice);
$('#voice-cancel').addEventListener('click',()=>cancelVoice());
$('#voice-send').addEventListener('click',()=>cancelVoice(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording)cancelVoice()});

let menuId=null,hold=null;
function hideMenu(){clearTimeout(hold);$('#msg-menu').hidden=true;menuId=null}
function showMenu(m,x,y){
 const menu=$('#msg-menu'),own=m.sender_id===user.id;
 menuId=m.id;
 const options=[['copy','Копировать']];
 if(own&&!m.media&&!isSticker(m.body))options.push(['edit','Изменить']);
 if(m.media)options.push(['save','Скачать']);
 if(!threadRows.has(m.id)&&!m.media)options.unshift(['view','Посмотреть']);
 if(own||peer||activeRoom?.owner_id===user.id)options.push(['pin',m.pinned_at?'Открепить':'Закрепить']);
 if(own)options.push(['delete','Удалить']);
 menu.innerHTML=options.map(([a,t])=>'<button type="button" data-cmd="'+a+'">'+t+'</button>').join('');
 menu.hidden=false;
 menu.style.left=Math.max(8,Math.min(x,window.innerWidth-menu.offsetWidth-10))+'px';
 menu.style.top=Math.max(8,Math.min(y,window.innerHeight-menu.offsetHeight-10))+'px';
}
const listBox=$('#private-messages');
const targetRow=e=>threadRows.get(e.target.closest('[data-message]')?.dataset.message);
listBox.addEventListener('contextmenu',e=>{const m=targetRow(e);if(m){e.preventDefault();clearTimeout(hold);showMenu(m,e.clientX,e.clientY)}});
listBox.addEventListener('keydown',e=>{const m=targetRow(e);if(m&&e.key==='F10'&&e.shiftKey){e.preventDefault();const b=e.target.getBoundingClientRect();showMenu(m,b.left,b.top)}});
let touchStart=null;
listBox.addEventListener('pointerdown',e=>{
 const m=targetRow(e);if(e.pointerType==='mouse'||!m)return;
 touchStart=[e.clientX,e.clientY];clearTimeout(hold);
 hold=setTimeout(()=>{if(threadRows.has(m.id))showMenu(m,...touchStart)},470)
});
listBox.addEventListener('pointermove',e=>{if(touchStart&&Math.hypot(e.clientX-touchStart[0],e.clientY-touchStart[1])>9)clearTimeout(hold)});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,()=>clearTimeout(hold));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#msg-menu'))hideMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideMenu()});
$('#private-scroll').addEventListener('scroll',hideMenu);
window.addEventListener('resize',hideMenu);
$('#msg-menu').addEventListener('click',async e=>{
 const m=threadRows.get(menuId)|| (pin?.id===menuId?pin:null),c=thread();hideMenu();if(!m||!c)return;
 try{
  switch(e.target.dataset.cmd){
   case 'view':modal('Закреплённое сообщение','<div class="private-bubble">'+(renderSticker(m.body)||esc(m.body))+'</div>');break;
   case 'save':return downloadFile(m);
   case 'copy':await navigator.clipboard.writeText(m.body);notice('NEX','Скопировано',null,{quiet:true});break;
   case 'pin':{
    const r=await sb.rpc('nex_pin',{k:c.k,mid:m.id,enabled:!m.pinned_at});
    if(r.error||!r.data)throw Error();if(current(c))loadThread();break
   }
   case 'delete':confirmErase(m.id,c);break;
   case 'edit':modal('Изменить сообщение','<form id="nex-edit"><input type="hidden" name="record_id" value="'+m.id+'"><label class="form-field">Текст<textarea name="body" rows="5" required maxlength="4000">'+esc(m.body)+'</textarea></label>'+submit('Сохранить')+'</form>');break;
  }
 }catch{$('#message-status').textContent='Не удалось выполнить действие.'}
});
function confirmErase(id,c){
 modal('Удалить сообщение?','<p class="auth-note">Сообщение исчезнет у всех участников.</p><form id="nex-erase"><input type="hidden" name="record_id" value="'+esc(id)+'"><input type="hidden" name="kind" value="'+c.k+'">'+submit('Удалить')+'</form>')
}
listBox.addEventListener('click',e=>{
 const m=targetRow(e);if(!m||menuId)return;
 if(e.target.dataset.file)downloadFile(m);
 if(e.target.dataset.retry)fillSlot(e.target.parentElement,m);
 if(e.target.dataset.photoOpen)modal('Фотография','<img class="full-photo" src="'+esc(e.target.src)+'" alt="Фотография">')
});
$('#pinned-bar').addEventListener('click',e=>{
 if(!pin)return;
 const el=listBox.querySelector('[data-message="'+pin.id+'"]');
 if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.animate([{opacity:.3},{opacity:1}],{duration:700})}
 else showMenu(pin,e.clientX,e.clientY)
});

let currentPack=0;
function closeStickers(){if(localAction==='sticker')signal(null);
 $('#sticker-panel').hidden=true;$('#sticker-panel').replaceChildren();$('.sticker-toggle').setAttribute('aria-expanded','false');
}
function openStickers(p=currentPack){
 if(!unlocked||(!peer&&!activeRoom)||$('#private-compose').hidden||!packs[p])return;
 currentPack=p;signal('sticker');
 const panel=$('#sticker-panel');
 panel.innerHTML='<div class="pack-switch">'+packs.map((name,i)=>'<button type="button" data-nex="pack" data-pack="'+i+'" aria-pressed="'+(i===p)+'">'+name+'</button>').join('')+'<button type="button" data-nex="stickers" aria-label="Скрыть стикеры">×</button></div><div class="sticker-grid">'+poses.map((name,i)=>'<button type="button" data-nex="send-sticker" data-pose="'+i+'" aria-label="Отправить стикер '+name+'">'+stickerArt(p,i)+name+'</button>').join('')+'</div>';
 panel.hidden=false;panel.scrollTop=0;$('.sticker-toggle').setAttribute('aria-expanded','true');
}
async function sendSticker(i){
 if(!poses[i]||(!peer&&!activeRoom)||$('#private-compose').hidden)return;
 const room=activeRoom,person=peer,g=generation;
 const msg={id:crypto.randomUUID(),body:stickerLabel(currentPack,i),...(room?{room_id:room.id}:{recipient_id:person.id})};
 busy=true;closeStickers();$('#message-status').textContent='';
 try{
  const result=await sb.from(room?'nex_room_messages':'nex_messages').insert(msg);
  if(result.error)throw result.error;
  if(g!==generation)return;
  if(room&&room===activeRoom)await roomMessages();else if(person&&person===peer)await messages();
  if((room&&room===activeRoom)||(person&&person===peer))$('#private-scroll').scrollTop=$('#private-scroll').scrollHeight;
  if(room)refreshRooms();else refresh();
 }catch(e){if(g===generation)$('#message-status').textContent=errText(e)}
}
$('#message-body').addEventListener('focus',closeStickers);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeStickers();if(dialog.open&&dialog.parentElement!==document.body&&!enrollment&&!issuedCodes)dialog.close()}});
function openPeer(p){leaveThread();closeStickers();if(!p||!profile)return;activeRoom=null;$('#private-compose').hidden=false;$('#private-note').textContent='Личная переписка · доступ только участникам';peer=p;lastRender='';$('#message-body').value='';$('#message-status').textContent='';$('#peer-avatar').innerHTML=avatarInner(p);$('#peer-avatar').dataset.profileColor=avatarColor(p);$('#peer-name').innerHTML=esc(p.display_name)+verified(p);$('#peer-username').textContent=p.is_official?'Официальный аккаунт NEX':p.status_text||'@'+p.username;$('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');if(dialog.open)dialog.close();if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();checkVisit();messages()}
function closePeer(){leaveThread();closeStickers();peer=null;activeRoom=null;$('#private-compose').hidden=false;lastRender='';root.classList.remove('dm-mode','in-chat');$('#private-messages').textContent='';$('#message-body').value='';if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);renderChats()}

let rooms=[],roomLast=new Map(),activeRoom=null,roomRefreshing=false,issuedCodes=null,recoveryChecked=false,qrRun=0,seenIncoming=new Set(),pendingTarget=null;
try{
 if(location.hash.startsWith('#notify=')){pendingTarget=decodeURIComponent(location.hash.slice(8));history.replaceState(null,'',location.pathname+location.search)}
 if(location.hash.startsWith('#pair='))history.replaceState(null,'',location.pathname+location.search);
}catch{}
const roomLabel=r=>r.kind==='channel'?'Канал':'Группа';
async function edge(name,action,data={},authRequired=true){
 const token=authRequired?(await currentSession())?.access_token:null;
 if(authRequired&&!token)throw Error('unauthorized');
 const r=await fetch(URL_BASE+'/functions/v1/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...data}),cache:'no-store'});
 const payload=await r.json().catch(()=>({error:'server'}));if(!r.ok||payload.error){const e=new Error(payload.error||'server');e.code=payload.error||'server';throw e;}return payload;
}
const callSecurity=(action,data={},authRequired=true)=>edge('nex-security',action,data,authRequired);
const callPush=(action,data={})=>edge('nex-push',action,data,true);
async function recoveryPanel(auto=false){
 if(!unlocked)return;
 if(issuedCodes){showCodes();return}
 try{
  const uid=user?.id;const result=await callSecurity('codes');if(!unlocked||user?.id!==uid)return;
  recoveryChecked=true;
  if(result.codes){issuedCodes=result.codes;showCodes();return}
  if(!auto)modal('Коды восстановления','<div class="security-status"><span class="security-dot enabled"></span><div><strong>Осталось кодов: '+Number(result.remaining)+'</strong><small>Каждый действует только один раз</small></div></div><p class="auth-note">Коды показываются только при создании. Вводите код вместе с вашим @ID, если забудете пароль. Подключённая 2FA при этом остаётся включённой.</p><button class="setting-row" data-nex="regenerate-codes">Создать новые коды <span>›</span></button>');
  else await showPairOrTarget();
 }catch(e){if(!auto)modal('Коды восстановления','<p class="form-error">Не удалось загрузить коды. Повторите попытку.</p>'+alt('recovery-codes','Повторить'));else{notice('Безопасность NEX','Откройте настройки безопасности, чтобы получить коды восстановления.',()=>recoveryPanel(),{quiet:true});await showPairOrTarget()}}
}
function showCodes(){
 modal('Сохраните три кода','<p class="auth-note">Они помогут восстановить пароль. Каждый код одноразовый. Никому их не передавайте — повторно показать эти коды невозможно.</p><div class="recovery-list">'+issuedCodes.map((c,i)=>'<div><span>'+String(i+1)+'</span><code>'+esc(c)+'</code></div>').join('')+'</div><button class="secondary-primary" data-nex="copy-codes">Скопировать все коды</button><button class="form-primary" data-nex="ack-codes">Я сохранил коды</button>');
 dialog.classList.add('codes-open');
}
function recoveryForm(){
 modal('Восстановление пароля','<p class="gate-copy">Введите свой @ID и один из трёх кодов восстановления.</p><form id="nex-recover">'+field('Ваш @ID','username','text','placeholder="@your_id" autocomplete="off" autocapitalize="none"')+field('Код восстановления','code','text','autocomplete="off" autocapitalize="characters" maxlength="40" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"')+field('Новый пароль','password','password','minlength="8" maxlength="72" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" maxlength="72" autocomplete="new-password"')+submit('Изменить пароль')+'</form>'+alt('login','Назад ко входу')+alt('reset','Восстановление по почте'));
}
let desktopPair=null,prepared=null;
function prepareQR(){
 if(handheld()||unlocked)return;
 const id=crypto.randomUUID(),scan=randomHex(24),pc=randomHex(24);
 const item={id,scan,pc};
 item.image=qrImage('NEX1:'+id+':'+scan).then(src=>item.src=src).catch(()=>null);
 prepared=item;
}
async function startQR(){
 if(handheld()){auth('login');return}
 if(!prepared)prepareQR();
 const run=++qrRun,item=prepared,{id,scan,pc}=item;
 prepared=null;desktopPair=null;
 modal('Вход по QR-коду','<p class="gate-copy">На телефоне откройте Настройки → Устройства и QR-код → Сканировать QR-код. Затем введите пароль на этом компьютере.</p><div id="qr-wait" class="qr-card">'+(item.src?'<img alt="QR-код входа в NEX" src="'+esc(item.src)+'">':'Готовим QR-код…')+'</div><p id="account-error" class="form-error" role="alert"></p>'+alt('login','Вход по почте'));
 try{
  const ready=callSecurity('pair_create',{id,scan,pc},false);
  item.image.then(src=>{if(src&&run===qrRun&&$('#qr-wait')&&!$('#qr-wait img')){const img=new Image();img.alt='QR-код входа в NEX';img.src=src;$('#qr-wait').replaceChildren(img)}});
  await ready;if(run!==qrRun||!$('#qr-wait'))return;
  if(!await item.image)throw Error('QR unavailable');
  if(run!==qrRun||!$('#qr-wait'))return;
  prepareQR();
  const tick=async()=>{
   if(run!==qrRun||!$('#qr-wait'))return;
   try{const res=await callSecurity('pair_poll',{id,pc},false);
    if(run!==qrRun||!$('#qr-wait'))return;
    if(res.username){
     qrRun++;desktopPair={id,pc};
     modal('Вход на компьютере','<p class="gate-copy">Телефон подтвердил аккаунт @'+esc(res.username)+'. Введите пароль для входа.</p><form id="nex-desktop-login">'+field('Пароль','password','password','autocomplete="current-password" maxlength="256"')+submit('Войти')+'</form>'+alt('qr','Новый QR-код')+alt('login','Вход по почте'));return
    }
    setTimeout(tick,1200);
   }catch(e){if(run===qrRun&&$('#qr-wait')){$('#qr-wait').textContent='Срок действия кода истёк или соединение прервано.';error('Создайте новый QR-код.');$('#qr-wait').insertAdjacentHTML('afterend','<button class="secondary-primary" data-nex="qr">Новый QR-код</button>')}}
  };setTimeout(tick,450);
 }catch(e){if(run===qrRun&&$('#qr-wait')){$('#qr-wait').innerHTML=alt('qr','Повторить');error(errText(e))}}
}
async function showPairOrTarget(){
 if(!unlocked||issuedCodes)return;
 if(pendingTarget){const target=pendingTarget;pendingTarget=null;await openTarget(target)}
}
let scannerStream=null,scannerRun=0,scannerFrame=0;
function stopScanner(){scannerRun=(scannerRun||0)+1;if(scannerFrame)cancelAnimationFrame(scannerFrame);scannerFrame=0;scannerStream?.getTracks().forEach(t=>t.stop());scannerStream=null}
function parsePair(raw){
 const m=String(raw).match(/^NEX1:([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}):([a-f0-9]{48})$/i);
 return m?{id:m[1],scan:m[2]}:null
}
async function acceptPair(raw){
 const claim=parsePair(raw);if(!claim||!unlocked)return;
 stopScanner();const run=scannerRun;
 $('#scan-status').textContent='Подключаем компьютер…';
 try{
  for(let n=0;;n++){
   try{await callSecurity('pair_approve',claim);break}
   catch(e){if(e.code!=='expired'||n>=3)throw e;await new Promise(resolve=>setTimeout(resolve,450));if(scannerRun!==run||!dialog.open)return}
  }
  if(scannerRun===run&&dialog.open){dialog.close();notice('Код принят','Введите пароль на компьютере.',null,{quiet:true})}
 }catch(e){if(scannerRun===run&&dialog.open)modal('Не удалось подключиться','<p class="form-error">'+esc(errText(e))+'</p>'+alt('scan-qr','Сканировать снова'))}
}
async function scanQR(){
 modal('Сканер NEX','<div class="scanner-view"><video id="scanner-video" playsinline muted></video><span></span></div><p class="auth-note" id="scan-status">Наведите камеру на код со своего компьютера. Сканирование сразу подключит ваш аккаунт для ввода пароля.</p>');
 const run=scannerRun;
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('camera');
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(run!==scannerRun||!dialog.open){stream.getTracks().forEach(t=>t.stop());return}
  scannerStream=stream;const video=$('#scanner-video');video.srcObject=stream;await video.play();
  const jsQR=(await import('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm')).default;
  if(run!==scannerRun)return;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});let last=0;
  const tick=t=>{if(run!==scannerRun||!dialog.open)return;if(t-last>150&&video.readyState>=2&&video.videoWidth){last=t;const scale=Math.min(1,640/video.videoWidth);canvas.width=Math.floor(video.videoWidth*scale);canvas.height=Math.floor(video.videoHeight*scale);ctx.drawImage(video,0,0,canvas.width,canvas.height);const frame=ctx.getImageData(0,0,canvas.width,canvas.height);const qr=jsQR(frame.data,frame.width,frame.height,{inversionAttempts:'dontInvert'});if(qr&&parsePair(qr.data)){
    const corners=Object.entries(qr.location).filter(([k])=>k.endsWith('Corner')).map(([,v])=>v);
    const frameBox=$('.scanner-view>span'),w=video.clientWidth,h=video.clientHeight,zoom=Math.max(w/frame.width,h/frame.height);
    if(corners.length===4&&frameBox){
     const xs=corners.map(v=>v.x*zoom+(w-frame.width*zoom)/2),ys=corners.map(v=>v.y*zoom+(h-frame.height*zoom)/2);
     Object.assign(frameBox.style,{left:Math.min(...xs)-7+'px',top:Math.min(...ys)-7+'px',width:Math.max(...xs)-Math.min(...xs)+14+'px',height:Math.max(...ys)-Math.min(...ys)+14+'px',borderColor:'#65ffd4'});
     $('#scan-status').textContent='Код NEX распознан';
    }
    setTimeout(()=>{if(run===scannerRun&&dialog.open)acceptPair(qr.data)},480);return
   }}scannerFrame=requestAnimationFrame(tick)};scannerFrame=requestAnimationFrame(tick);
 }catch{if(run===scannerRun){stopScanner();const el=$('#scan-status');if(el)el.textContent='Разрешите NEX доступ к камере в настройках браузера и откройте сканер снова.'}}
}
function devices(){modal('Устройства','<div class="device-card"><span>▣</span><div><strong>Текущее устройство</strong><small>Активный сеанс</small></div></div><p class="auth-note">На компьютере откройте вход по QR-коду. Сканируйте код только со своего компьютера. После сканирования введите пароль на ПК.</p>'+(handheld()?'<button class="form-primary" data-nex="scan-qr">Сканировать QR-код</button>':'')+'<button class="setting-row" data-nex="security">Защита аккаунта <span>›</span></button><button class="setting-row danger" data-nex="logout-other">Завершить другие сеансы</button><p class="form-error" id="account-error" role="status"></p>')}

async function notifications(){
 const p=notificationPrefs();modal('Уведомления и звуки','<div class="settings-section"><label class="switch-row"><span><strong>Звук сообщений</strong><small>Мягкий сигнал нового сообщения</small></span><input type="checkbox" data-notification="sound" '+(p.sound?'checked':'')+'></label><label class="switch-row"><span><strong>Всплывающие уведомления</strong><small>Показывать уведомление в NEX</small></span><input type="checkbox" data-notification="popups" '+(p.popups?'checked':'')+'></label><label class="switch-row"><span><strong>Предпросмотр сообщений</strong><small>Имя отправителя и текст</small></span><input type="checkbox" data-notification="preview" '+(p.preview?'checked':'')+'></label><button class="setting-row" data-nex="test-notification">Проверить звук и уведомление <span>›</span></button></div><div class="settings-section"><h3>Уведомления устройства</h3><div id="push-status" class="auth-note">Проверяем подписку…</div><button class="form-primary" data-nex="push-on">Включить push-уведомления</button><button class="form-alt" data-nex="push-off">Отключить на этом устройстве</button><p class="auth-note">На iPhone: Safari → Поделиться → На экран «Домой». Откройте NEX с иконки и нажмите «Включить push-уведомления».</p></div><p class="form-error" id="account-error" role="status"></p>');
 try{const s=await activeSubscription();if($('#push-status'))$('#push-status').textContent=s?'Уведомления устройства включены':pushSupported()?'Уведомления устройства выключены':'Для push установите NEX на главный экран iPhone.'}catch{if($('#push-status'))$('#push-status').textContent='Не удалось проверить подписку.'}
 try{await callPush('key');if($('#push-status'))$('#push-status').textContent+=' · сервер готов'}catch{if($('#push-status'))$('#push-status').textContent+=' · сервер push недоступен'}
}
let officialReady=false,officialSnapshot='',officialRevision=0;
function canPublish(){return unlocked&&profile?.is_official===true&&profile?.can_publish_official===true}
function officialChanged(state='ready',scroll=false){
 window.dispatchEvent(new CustomEvent('nex:channel-update',{detail:{state,scroll}}));if(unlocked)renderChats()
}
async function refreshOfficialPosts(scroll=false){
 if(!unlocked)return;
 const revision=++officialRevision,g=generation;
 try{
  const {data,error:e}=await sb.from('nex_official_posts').select('id,title,body,art,created_at,photo_version').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1000);
  if(g!==generation||!unlocked||revision!==officialRevision)return;
  if(e)throw e;
  const rows=(data||[]).slice().reverse(),next=JSON.stringify(rows);
  if(next!==officialSnapshot||!officialReady||scroll){replacePosts(rows);officialSnapshot=next;officialReady=true;officialChanged('ready',scroll)}
 }catch(e){if(g===generation&&revision===officialRevision&&!officialReady)officialChanged('error')}
}
const photoCache=new Map();
async function loadPhoto(el){
 if(!el.isConnected||!unlocked)return;
 const version=el.dataset.photo,g=generation;
 let src=photoCache.get(version);
 if(!src){
  const r=await sb.from('nex_official_posts').select('photo').eq('id',el.dataset.id).eq('photo_version',version).maybeSingle();
  if(g!==generation||!el.isConnected||el.dataset.photo!==version||!r.data?.photo?.startsWith('data:image/jpeg;base64,'))return;
  src=r.data.photo;if(photoCache.size>=25)photoCache.delete(photoCache.keys().next().value);photoCache.set(version,src);
 }
 el.src=src;
}
const photoObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){photoObserver.unobserve(entry.target);loadPhoto(entry.target)}},{rootMargin:'350px'});
window.addEventListener('nex:load-photos',()=>{photoObserver.disconnect();document.querySelectorAll('#posts [data-photo]').forEach(el=>photoObserver.observe(el))});
async function postImage(file){
 if(!file?.size||file.size>25000000||!file.type.startsWith('image/'))throw {code:'bad_photo'};
 const image=new Image(),url=URL.createObjectURL(file);
 try{
  image.src=url;await image.decode();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  for(const size of [1600,1280,960,720,512]){
   const k=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));
   canvas.width=Math.max(1,Math.round(image.naturalWidth*k));canvas.height=Math.max(1,Math.round(image.naturalHeight*k));
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const result=canvas.toDataURL('image/jpeg',.81);if(result.length<=480000)return result;
  }throw Error();
 }catch{throw {code:'bad_photo'}}finally{URL.revokeObjectURL(url)}
}
document.addEventListener('change',async e=>{
 const input=e.target;if(input.id!=='post-file'||!input.files[0])return;
 const preview=$('#post-preview'),file=input.files[0];
 try{const src=await postImage(file);if(input.files[0]!==file)return;delete preview.dataset.photo;preview.src=src;preview.hidden=false;input.form.elements.remove_photo.checked=false;error('')}
 catch{input.value='';error('Выберите фото JPG или PNG до 25 МБ.')}
});
function officialEditor(id=null){
 if(!canPublish())return;
 const post=id?posts.find(p=>p.id===String(id)):null;
 if(id&&!post)return;
 modal(post?'Редактировать публикацию':'Новая публикация','<div class="official-publish-as"><img src="./icons/icon.svg?v=92" alt=""><span><strong>NEX '+badge('Официальный канал NEX')+'</strong><small>Публикация от имени канала</small></span></div><form id="nex-official-post">'+(post?'<input type="hidden" name="record_id" value="'+esc(post.id)+'">':'')+'<label class="form-field">Заголовок <small>необязательно</small><input type="text" name="title" maxlength="120" placeholder="Например, обновление NEX" value="'+esc(post?.title||'')+'"></label><label class="photo-pick">Добавить или заменить фото<input type="file" id="post-file" name="photo" accept="image/*"></label><img class="post-photo" id="post-preview" alt="Предпросмотр" hidden><label class="profile-remove"><input type="checkbox" name="remove_photo"> Убрать фото</label><label class="form-field">Текст публикации<textarea name="body" rows="6" maxlength="8000" placeholder="Расскажите о новостях…">'+esc(post?.body||'')+'</textarea></label><p class="auth-note">Запись увидят все зарегистрированные пользователи мессенджера.</p>'+submit(post?'Сохранить изменения':'Опубликовать')+'</form>'+alt('close','Отмена'));
 if(post?.photo_version){const el=$('#post-preview');el.dataset.id=post.id;el.dataset.photo=post.photo_version;el.hidden=false;loadPhoto(el)}
}
function officialDelete(id){
 if(!canPublish()||!posts.some(p=>p.id===String(id)))return;
 modal('Удалить публикацию?','<p class="auth-note">Публикация исчезнет из официального канала у всех пользователей. Это действие нельзя отменить.</p><form id="nex-official-delete"><input type="hidden" name="record_id" value="'+esc(id)+'">'+submit('Удалить публикацию')+'</form>'+alt('close','Отмена'));
}
async function refreshRooms(){
 if(!unlocked)return;if(roomRefreshing){roomsPending=true;return}roomRefreshing=true;const g=generation;
 try{
  const r=await sb.from('nex_rooms').select('id,owner_id,kind,title,description,created_at').order('created_at',{ascending:false});
  if(r.error)throw r.error;if(g!==generation)return;rooms=r.data||[];
  const result=await sb.from('nex_room_inbox').select('*').order('created_at',{ascending:false});if(result.error)throw result.error;if(g!==generation)return;
  const last=new Map();for(const m of result.data||[])if(!last.has(m.room_id))last.set(m.room_id,m);roomLast=last;
  if(activeRoom&&!rooms.some(r=>r.id===activeRoom.id))closePeer();
  renderChats();if(activeRoom)await roomMessages();
 }catch{}finally{roomRefreshing=false;if(roomsPending){roomsPending=false;refreshRooms()}}
}

let pickedMembers=new Map(),roomDraft=null;
function memberPicker(){return '<label class="form-field">Добавить по @ID<textarea name="usernames" rows="2" placeholder="@alex, @maria"></textarea></label><div id="picked-members">'+[...pickedMembers.values()].map(p=>'<span class="member-chip">'+esc('@'+p.username)+' <button type="button" data-nex="unpick" data-id="'+esc(p.id)+'" aria-label="Убрать">×</button></span>').join('')+'</div>'}
function createRoom(kind,resume=false){
 if(!resume){pickedMembers.clear();roomDraft=null}
 modal(kind==='channel'?'Создать канал':'Создать группу','<form id="nex-create-room"><input type="hidden" name="kind" value="'+kind+'">'+field('Название','title','text','maxlength="70" placeholder="Название" value="'+esc(roomDraft?.title||'')+'"')+memberPicker()+'<p class="auth-note">'+(kind==='channel'?'Публиковать сообщения сможет создатель.':'Участники смогут общаться друг с другом.')+'</p>'+submit('Создать')+'</form>');
 if(resume&&roomDraft)$('#nex-create-room [name=usernames]').value=roomDraft.usernames||'';
}
async function resolveMembers(raw){
 const names=[...new Set(String(raw||'').split(/[\s,;]+/).filter(Boolean).map(normalize))];
 if(names.length>30||names.some(n=>!validName(n)))throw {code:'bad_members'};
 const members=new Map(pickedMembers);if(names.length){const r=await sb.from('nex_profiles').select(columns).in('username',names);if(r.error)throw r.error;const got=new Set(r.data.map(p=>p.username));const missing=names.filter(n=>!got.has(n));if(missing.length)throw {code:'missing_members',message:missing.map(n=>'@'+n).join(', ')};r.data.forEach(p=>members.set(p.id,p))}
 members.delete(user.id);if(members.size>30)throw {code:'bad_members'};return [...members.keys()]
}
async function addMembers(room,ids){
 if(!ids.length)return;const existing=await sb.from('nex_room_members').select('user_id').eq('room_id',room.id).in('user_id',ids);if(existing.error)throw existing.error;const present=new Set(existing.data.map(x=>x.user_id));const rows=ids.filter(id=>!present.has(id)).map(user_id=>({room_id:room.id,user_id}));if(rows.length){const r=await sb.from('nex_room_members').insert(rows);if(r.error)throw r.error}
}
function openRoom(r){leaveThread();closeStickers();
 if(!r||!unlocked)return;
 peer=null;activeRoom=r;lastRender='';$('#message-body').value='';$('#message-status').textContent='';
 $('#peer-avatar').textContent=initials(r.title);delete $('#peer-avatar').dataset.profileColor;$('#peer-name').textContent=r.title;$('#peer-username').textContent=roomLabel(r);
 $('#private-note').textContent=r.kind==='channel'?'Канал · публикации создателя':'Групповая переписка';
 $('#private-compose').hidden=r.kind==='channel'&&r.owner_id!==user.id;
 $('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';
 root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');if(dialog.open)dialog.close();
 if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();statusLine();roomMessages();
}

async function roomInfo(resume=false){
 if(!resume){pickedMembers.clear();roomDraft=null}
 const r=activeRoom;if(!r)return;
 modal(roomLabel(r),'<p class="auth-note">Загрузка участников…</p>');
 try{
  const m=await sb.from('nex_room_members').select('user_id').eq('room_id',r.id);if(m.error)throw m.error;
  const ids=m.data.map(x=>x.user_id);let people=[];if(ids.length){const q=await sb.from('nex_profiles').select(columns).in('id',ids);if(q.error)throw q.error;people=q.data}
  if(activeRoom?.id!==r.id||!dialog.open)return;
  const owner=r.owner_id===user.id;
  modal(roomLabel(r),'<div class="modal-center"><div class="person-avatar profile-avatar" style="margin:auto">'+esc(initials(r.title))+'</div><h3>'+esc(r.title)+'</h3><p>'+people.length+' участник(ов)</p></div>'+(r.description?'<p class="auth-note">'+esc(r.description)+'</p>':'')+''+(owner?'<form id="nex-room-invite">'+memberPicker()+submit('Добавить участников')+'</form>':'')+'<div class="settings-section"><h3>Участники</h3>'+people.map(p=>'<div class="member-row">'+avatar(p)+'<span><strong>'+esc(p.display_name)+verified(p)+'</strong><small>@'+esc(p.username)+(p.id===r.owner_id?' · Создатель':'')+'</small></span>'+(owner&&p.id!==r.owner_id?'<button class="danger" data-nex="room-remove" data-id="'+esc(p.id)+'">Удалить</button>':'')+'</div>').join('')+'</div>'+(!owner?'<button class="setting-row danger" data-nex="room-leave">Покинуть '+(r.kind==='channel'?'канал':'группу')+'</button>':'')+(owner?'':'<p class="form-error" id="account-error" role="status"></p>'));
  if(resume&&roomDraft&&$('#nex-room-invite'))$('#nex-room-invite [name=usernames]').value=roomDraft.usernames||'';
 }catch(e){error(errText(e))}
}
async function openTarget(target){
 if(!unlocked)return;const [kind,id]=String(target).split(':');if(!/^[a-f0-9-]{36}$/i.test(id||''))return;
 if(kind==='room'){const r=await sb.from('nex_rooms').select('*').eq('id',id).maybeSingle();if(r.data)openRoom(r.data)}
 else if(kind==='dm'){const p=await sb.from('nex_profiles').select(columns).eq('id',id).maybeSingle();if(p.data)openPeer(p.data)}
}
async function onIncoming(m,kind){
 if(!unlocked||!m?.id||m.sender_id===user?.id||seenIncoming.has(m.id))return;
 seenIncoming.add(m.id);if(seenIncoming.size>500)seenIncoming.delete(seenIncoming.values().next().value);
 const origin={k:kind,t:m.room_id||m.sender_id};
 if(watching(origin)){playTone(true);return}
 const g=generation,p=await sb.from('nex_profiles').select(columns).eq('id',m.sender_id).maybeSingle();
 if(watching(origin))return;
 if(document.hidden&&await activeSubscription().catch(()=>null))return;
 if(g!==generation||!unlocked)return;
 const name=p.data?.display_name||'NEX';
 if(kind==='room'){const r=rooms.find(x=>x.id===m.room_id);incoming(r?.title||'NEX',name+': '+preview(m),()=>r?openRoom(r):openTarget('room:'+m.room_id))}
 else incoming(name,preview(m),()=>{if(p.data)openPeer(p.data)});
}

function clearChats(){leaveThread();closeStickers();searchSeq++;clearTimeout(searchTimer);directory.clear();$('#people-results').replaceChildren();
 previousDM=previousRooms='';
 peer=null;activeRoom=null;rooms=[];roomLast.clear();roomRefreshing=false;found=null;chats=[];lastRender='';refreshing=false;seenIncoming.clear();
 root.classList.remove('dm-mode','in-chat');
 $('#private-messages').textContent='';$('#message-body').value='';$('#message-status').textContent='';
 $('#real-chats').textContent='';$('#room-chats').textContent='';$('#chat-search').value='';
 if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);
 if(channel){sb.removeChannel(channel);channel=null}
}
async function syncSession(session){
 const g=++generation;
 if(user?.id!==session?.user?.id){recoveryChecked=false;issuedCodes=null;dialog.classList.remove('codes-open')}
 setAccess(false);clearChats();profile=null;user=session?.user||null;enrollment=null;mfaFactor=null;
 if(!user){recovering=false;issuedCodes=null;recoveryChecked=false;dialog.classList.remove('codes-open');welcome();return}
 modal('Проверяем аккаунт','<p class="gate-copy" role="status">Загрузка…</p>');
 try{
  const verifiedUser=await sb.auth.getUser();if(verifiedUser.error)throw verifiedUser.error;
  if(g!==generation)return;
  if(verifiedUser.data.user?.id!==user.id)throw Error('session mismatch');
  const aal=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(aal.error)throw aal.error;
  if(g!==generation)return;
  if(aal.data.nextLevel==='aal2'&&aal.data.currentLevel!=='aal2'){
    const factors=await sb.auth.mfa.listFactors();if(factors.error)throw factors.error;
    if(g!==generation)return;
    const totp=factors.data.totp.filter(f=>f.status==='verified');
    if(!totp.length)throw Error('missing factor');
    mfaPrompt(totp);return;
  }
  if(recovering){passwordForm();return;}
  const r=await sb.from('nex_profiles').select(columns+',can_publish_official').eq('id',user.id).maybeSingle();
  if(g!==generation)return;
  if(r.error)throw r.error;
  profile=r.data;
  if(!profile){profileForm();return}
  $('#gate-content').textContent='';setAccess(true);
  if(!matchMedia('(max-width:700px)').matches)root.classList.add('in-chat');
  $('#account-btn').innerHTML=esc('@'+profile.username)+verified(profile);root.dataset.profileName=profile.display_name;root.dataset.profileId='@'+profile.username;root.dataset.profileAvatar=safeAvatar(profile);root.dataset.profileColor=avatarColor(profile);root.dataset.profileOfficial=String(profile.is_official===true);root.dataset.officialPublisher=String(canPublish());
  label('Подключено к NEX');renderChats();
  const id=user.id;
  pulse();
  channel=sb.channel('nex-'+id+'-'+g)
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_activity'},p=>{if(g===generation&&p.new?.actor)showAction(p.new)})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_reads'},p=>{if(g!==generation)return;if(p.new.reader===id){p.new.kind==='room'?refreshRooms():refresh()}else if(thread())loadThread()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'nex_messages'},()=>{if(g===generation)refresh()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'nex_room_messages'},()=>{if(g===generation)refreshRooms()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_messages',filter:'recipient_id=eq.'+id},p=>{if(g===generation){refresh();onIncoming(p.new,'dm')}})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_messages',filter:'sender_id=eq.'+id},()=>{if(g===generation)refresh()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_room_messages'},p=>{if(g===generation){refreshRooms();onIncoming(p.new,'room')}})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_room_members',filter:'user_id=eq.'+id},()=>{if(g===generation)refreshRooms()})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_official_posts'},()=>{if(g===generation)refreshOfficialPosts()})
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'nex_messages'},p=>{if(g===generation)forgetMessage(p.old.id,false)})
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'nex_room_messages'},p=>{if(g===generation)forgetMessage(p.old.id,true)})
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'nex_room_members'},()=>{if(g===generation)refreshRooms()})
    .subscribe(status=>{if(status==='SUBSCRIBED'&&g===generation){refresh();refreshRooms();refreshOfficialPosts()}});
  refresh();refreshRooms();refreshOfficialPosts();
  if(!recoveryChecked)recoveryPanel(true);else showPairOrTarget();
 }catch(e){
   if(g!==generation)return;
   modal('Не удалось открыть аккаунт','<p class="form-error">'+esc(errText(e))+'</p><button class="form-primary" data-nex="retry-session">Повторить</button>'+alt('logout','Выйти'));
 }
}
async function currentSession(){const r=await sb.auth.getSession();if(r.error)throw r.error;return r.data.session}
async function boot(){
 try{
  prepareQR();
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm');
  sb=createClient(URL_BASE,KEY,{auth:{storageKey:'sb-gngipfezkloewlwmpqer-auth-token',storage:window.localStorage,flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  sb.auth.onAuthStateChange((event,session)=>{
   if(event==='PASSWORD_RECOVERY'){recovering=true;setTimeout(()=>syncSession(session),0);return}
   if(event==='INITIAL_SESSION'||event==='SIGNED_OUT'||(event==='SIGNED_IN'&&!busy&&session?.user?.id!==user?.id))setTimeout(async()=>{
     try{const current=await currentSession();if(!busy&&(!current||!unlocked||current.user.id!==user?.id))await syncSession(current)}
     catch{modal('Проверка входа','<p class="auth-note">Не удалось проверить сохранённый сеанс.</p>'+alt('retry-session','Повторить'))}
   },0);
   if(event==='TOKEN_REFRESHED'&&!busy&&unlocked)setTimeout(async()=>{
     try{const a=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(a.error||a.data.nextLevel==='aal2'&&a.data.currentLevel!=='aal2')await syncSession(await currentSession())}catch{}
   },0);
  });
  window.addEventListener('pageshow',async e=>{if(e.persisted&&!busy){const current=await currentSession();if(!current||current.user.id!==user?.id||!unlocked)await syncSession(current)}});
  setInterval(()=>{if(unlocked&&!document.hidden)pulse()},15000);
  setInterval(()=>{if(peer&&!document.hidden)checkVisit()},7000);
  setInterval(()=>{if(document.visibilityState==='visible'&&unlocked){refresh();refreshRooms();refreshOfficialPosts()}},5000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&unlocked){refresh();refreshRooms();refreshOfficialPosts()}});
 }catch(e){modal('NEX недоступен','<p class="gate-copy">Не удалось подключиться к сервису. Проверьте интернет и повторите.</p><button class="form-primary" data-nex="retry">Повторить</button>')}
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.action==='open'&&unlocked){leaveThread();closeStickers();
  if(peer||activeRoom){peer=null;activeRoom=null;lastRender='';root.classList.remove('dm-mode');if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search)}
  root.classList.add('in-chat');renderChats();return
 }
 
 const a=b.dataset.nex;if(!a||busy)return;
 if(!unlocked&&!['signup','login','reset','recover','qr','logout','retry','retry-session'].includes(a))return;
 try{
  switch(a){
   case'retry':location.reload();break;
   case'retry-session':await syncSession(await currentSession());break;
   case'stickers':if($('#sticker-panel').hidden)openStickers();else closeStickers();break;
   case'pack':openStickers(Number(b.dataset.pack));break;
   case'send-sticker':await sendSticker(Number(b.dataset.pose));break;
   case'account':account();break;

   case'official-compose':officialEditor();break;
   case'official-edit':officialEditor(b.dataset.id);break;
   case'official-delete':officialDelete(b.dataset.id);break;
   case'official-refresh':await refreshOfficialPosts();break;
   case'peer-info':if(activeRoom)await roomInfo();else if(peer)modal('Профиль',profileView(peer));break;
   case'find':find();break;
   case'close':
    if(issuedCodes)return;
    if(enrollment){const id=enrollment.id;enrollment=null;await sb.auth.mfa.unenroll({factorId:id})}
    dialog.close();break;
   case'login':auth();break;
   case'signup':auth('signup');break;
   case'reset':auth('reset');break;
   case'recover':recoveryForm();break;
   case'qr':await startQR();break;
   case'scan-qr':await scanQR();break;
   case'recovery-codes':await recoveryPanel();break;
   case'regenerate-codes':modal('Новые коды восстановления','<p class="auth-note">Новые три кода аннулируют все прежние. Для подтверждения введите пароль аккаунта.</p><form id="nex-regenerate">'+field('Текущий пароль','password','password','autocomplete="current-password"')+submit('Создать новые коды')+'</form>'+alt('recovery-codes','Отмена'));break;
   case'copy-codes':if(issuedCodes)await navigator.clipboard.writeText(issuedCodes.join('\n'));break;
   case'ack-codes':issuedCodes=null;dialog.classList.remove('codes-open');dialog.close();await showPairOrTarget();break;
   case'devices':devices();break;
   case'logout-other':{const r=await sb.auth.signOut({scope:'others'});if(r.error)throw r.error;error('Другие сеансы завершены');break}
   case'notifications':await notifications();break;
   case'test-notification':notice('NEX','Так выглядит новое уведомление.',null);break;
   case'push-on':try{await enablePush(callPush,notificationPrefs());pulse();await notifications()}catch(e){error(e.message||'Не удалось включить уведомления.')}break;
   case'push-off':await disablePush(callPush);await notifications();break;
   case'create-group':createRoom('group');break;
   case'create-channel':createRoom('channel');break;
   case'room':openRoom(rooms.find(r=>r.id===b.dataset.id));break;
   case'room-remove':if(activeRoom&&activeRoom.owner_id===user.id){const r=await sb.from('nex_room_members').delete().eq('room_id',activeRoom.id).eq('user_id',b.dataset.id);if(r.error)throw r.error;await roomInfo()}break;
   case'room-leave':if(activeRoom){const r=await sb.from('nex_room_members').delete().eq('room_id',activeRoom.id).eq('user_id',user.id);if(r.error)throw r.error;dialog.close();closePeer();refreshRooms()}break;
   case'pick-status':b.closest('form').elements.status_text.value=b.dataset.value;document.querySelectorAll('.status-picks button').forEach(el=>el.classList.toggle('chosen',el===b));break;
   case'edit-profile':profileForm(true);break;
   case'security':await security();break;
   case'change-password':passwordForm();break;
   case'copy-id':await navigator.clipboard.writeText('@'+profile.username);error('ID скопирован');break;
   case'copy-secret':if(enrollment)await navigator.clipboard.writeText(enrollment.totp.secret);break;
   case'enroll':busy=true;b.disabled=true;await enroll();break;
   case'cancel-enroll':if(enrollment){const r=await sb.auth.mfa.unenroll({factorId:enrollment.id});if(r.error)throw r.error;enrollment=null}await security();break;
   case'remove-factor':
    modal('Удалить приложение?','<p class="auth-note">После удаления этого приложения его коды перестанут работать. Если других приложений нет, двухфакторная защита отключится.</p><button class="form-primary" data-nex="confirm-remove" data-id="'+esc(b.dataset.id)+'">Удалить</button>'+alt('security','Отмена'));break;
   case'confirm-remove':{
    busy=true;b.disabled=true;const r=await sb.auth.mfa.unenroll({factorId:b.dataset.id});if(r.error)throw r.error;
    const s=await sb.auth.refreshSession();if(s.error)throw s.error;await security();break;
   }
   case'logout':{
    busy=true;try{await disablePush(callPush)}catch{}const r=await sb.auth.signOut({scope:'local'});if(r.error)throw r.error;
    await syncSession(null);break;
   }
   case'peer':openPeer(chats.find(c=>c.person.id===b.dataset.id)?.person);break;
   case'directory':{const person=directory.get(b.dataset.id);if(person){$('#chat-search').value='';$('#chat-search').dispatchEvent(new Event('input'));openPeer(person)}break}
   case'back':closePeer();break;
  }
 }catch(e){error(errText(e))}finally{busy=false;b.disabled=false}
});
document.addEventListener('submit',async e=>{
 const form=e.target,formId=form.getAttribute("id")||"";if(!formId.startsWith('nex-')&&formId!=='message-form')return;
 e.preventDefault();if(!sb||busy)return;
 if(!unlocked&&!['nex-desktop-login','nex-signup','nex-login','nex-reset','nex-recover','nex-new-password','nex-profile','nex-mfa'].includes(formId))return;
 busy=true;const btn=form.querySelector('button[type=submit]');if(btn)btn.disabled=true;const d=new FormData(form);error('');
 try{
  if(formId==='nex-signup'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   const username=normalize(d.get('username')),display_name=String(d.get('display_name')).trim();
   if(!validName(username)||!display_name){error('Укажите имя и допустимый уникальный @ID.');return}
   const email=String(d.get('email')).trim();
   const r=await sb.auth.signUp({email,password:d.get('password'),options:{emailRedirectTo:REDIRECT,data:{nex_username:username,nex_display_name:display_name}}});
   if(r.error)throw r.error;
   if(r.data.session){await syncSession(r.data.session)}
   else if(r.data.user){
     modal('Регистрация','<p class="auth-note">Сервер требует подтверждение почты или аккаунт уже существует. Проверьте входящие письма, в том числе спам, либо попробуйте войти. Чаты откроются только после успешного входа.</p>'+alt('login','Ко входу'));
   }else throw Error('signup result');
  }else if(formId==='nex-edit'){
   const c=thread(),body=String(d.get('body')||'').trim();
   if(!body){error('Введите текст');return}
   const r=await sb.from(msgTable(c)).update({body}).eq('id',d.get('record_id')).eq('sender_id',user.id).select('id').single();
   if(r.error)throw r.error;
   dialog.close();c.k==='dm'?refresh():refreshRooms()
  }else if(formId==='nex-erase'){
   const room=d.get('kind')==='room',id=d.get('record_id');
   const res=await sb.from(room?'nex_room_messages':'nex_messages').delete().eq('id',id).eq('sender_id',user.id).select('id').maybeSingle();
   if(res.error||!res.data)throw res.error||Error();
   const old=threadRows.get(id)||pin;
   if(old?.media&&old.id===id){
    const path=mediaKey(old,{k:room?'room':'dm'});
    storage().remove([path]).then(r=>{if(r.error)notice('NEX','Сообщение удалено, но не удалось очистить файл.',null,{quiet:true})});
   }
   dialog.close();forgetMessage(id,room);room?refreshRooms():refresh();
  }else if(formId==='nex-official-post'){
   if(!canPublish())throw {code:'42501'};
   const title=String(d.get('title')||'').trim(),body=String(d.get('body')||'').trim(),id=d.get('record_id');const values={title,body};
   if(d.has('remove_photo'))values.photo=null;else if(d.get('photo')?.size)values.photo=await postImage(d.get('photo'));
   if(!body&&!values.photo&&!(id&&!d.has('remove_photo')&&posts.find(p=>p.id===id)?.photo_version)){error('Добавьте текст или фотографию.');return}
   const r=id?await sb.from('nex_official_posts').update(values).eq('id',id).select('id').single():await sb.from('nex_official_posts').insert(values).select('id').single();
   if(r.error)throw r.error;
   dialog.close();await refreshOfficialPosts(!id);notice('NEX',id?'Публикация обновлена':'Публикация отправлена в официальный канал',null,{quiet:true});
  }else if(formId==='nex-official-delete'){
   if(!canPublish())throw {code:'42501'};
   const r=await sb.from('nex_official_posts').delete().eq('id',d.get('record_id')).select('id').single();if(r.error)throw r.error;
   dialog.close();
   const removed=posts.findIndex(p=>p.id===String(r.data.id));if(removed>=0){photoCache.delete(posts[removed].photo_version);posts.splice(removed,1)}
   officialRevision++;officialSnapshot='';officialChanged('ready');refreshOfficialPosts();notice('NEX','Публикация удалена',null,{quiet:true});
  }else if(formId==='nex-login'){
   const r=await sb.auth.signInWithPassword({email:String(d.get('email')).trim(),password:d.get('password')});
   if(r.error)throw r.error;await syncSession(r.data.session);
  }else if(formId==='nex-regenerate'){
   const r=await callSecurity('regenerate',{password:d.get('password')});issuedCodes=r.codes;showCodes();
  }else if(formId==='nex-recover'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   await callSecurity('recover',{username:normalize(d.get('username')),code:d.get('code'),password:d.get('password')},false);
   modal('Пароль изменён','<p class="auth-note">Код использован. Войдите с новым паролем. Если была подключена 2FA, потребуется код из Authenticator.</p>'+alt('login','Войти'));
  }else if(formId==='nex-desktop-login'){
   if(!desktopPair||handheld())return;
   const tokens=await callSecurity('pair_finish',{...desktopPair,password:d.get('password')},false);
   if(!tokens.access_token)throw {code:'expired'};
   desktopPair=null;const login=await sb.auth.setSession(tokens);if(login.error)throw login.error;
   await syncSession(login.data.session);
  }else if(formId==='nex-create-room'){
   const kind=d.get('kind'),title=String(d.get('title')).trim();if(!title||!['group','channel'].includes(kind))return;
   const ids=await resolveMembers(d.get('usernames'));
   const r=await sb.from('nex_rooms').insert({kind,title,description:''}).select().single();if(r.error)throw r.error;
   rooms.unshift(r.data);
   try{await addMembers(r.data,ids)}catch(e){openRoom(r.data);notice('Группа создана','Не удалось добавить всех участников. Добавьте их в информации о чате.',()=>roomInfo(),{quiet:true});refreshRooms();return}
   pickedMembers.clear();roomDraft=null;openRoom(r.data);refreshRooms();
  }else if(formId==='nex-room-invite'){
   if(!activeRoom||activeRoom.owner_id!==user.id)return;const ids=await resolveMembers(d.get('usernames'));if(!ids.length){error('Выберите хотя бы одного пользователя.');return}await addMembers(activeRoom,ids);pickedMembers.clear();roomDraft=null;await roomInfo();
  }else if(formId==='nex-reset'){
   const r=await sb.auth.resetPasswordForEmail(String(d.get('email')).trim(),{redirectTo:REDIRECT});if(r.error)throw r.error;
   modal('Проверьте почту','<p class="auth-note">Если аккаунт существует, придёт ссылка для восстановления пароля.</p>'+alt('login','Ко входу'));
  }else if(formId==='nex-new-password'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   const r=await sb.auth.updateUser({password:d.get('password')});if(r.error)throw r.error;
   recovering=false;await syncSession(await currentSession());if(unlocked)modal('Пароль изменён','<p class="auth-note">Новый пароль сохранён.</p>'+alt('account','Мой профиль'));
  }else if(formId==='nex-profile'){
   if(!user)return;
   const values={display_name:String(d.get('display_name')).trim(),username:normalize(d.get('username')),bio:String(d.get('bio')||'').trim(),status_text:String(d.get('status_text')||'').trim(),profile_color:String(d.get('profile_color')||'violet')};
   if(d.has('remove_avatar'))values.avatar_url='';else if(d.get('avatar_file')?.size)values.avatar_url=await encodeAvatar(d.get('avatar_file'));
   if(!validName(values.username)||!values.display_name){error('Укажите имя и допустимый уникальный @ID.');return}
   const r=profile?await sb.from('nex_profiles').update(values).eq('id',user.id):await sb.from('nex_profiles').insert(values);
   if(r.error)throw r.error;
   if(profile&&unlocked){
    Object.assign(profile,values);root.dataset.profileName=profile.display_name;root.dataset.profileId='@'+profile.username;root.dataset.profileAvatar=safeAvatar(profile);root.dataset.profileColor=avatarColor(profile);$('#account-btn').innerHTML=esc('@'+profile.username)+verified(profile);account();
   }else await syncSession(await currentSession());
  }else if(formId==='nex-mfa'||formId==='nex-enroll'){
   const factorId=formId==='nex-enroll'?enrollment?.id:(d.get('factor')||mfaFactor);
   if(!factorId)return;const code=String(d.get('code')).trim();if(!/^\d{6}$/.test(code)){error('Введите 6 цифр.');return}
   const r=await sb.auth.mfa.challengeAndVerify({factorId,code});if(r.error)throw r.error;
   const wasEnrollment=formId==='nex-enroll';enrollment=null;
   await syncSession(await currentSession());if(wasEnrollment&&unlocked)await security();
  }else if(formId==='message-form'){
   const p=peer,u=user,room=activeRoom,body=$('#message-body').value.trim();if((!p&&!room)||!u||!profile||!body)return;signal(null);
   if(room){const res=await sb.from('nex_room_messages').insert({id:crypto.randomUUID(),room_id:room.id,body});if(res.error)throw res.error;if(activeRoom?.id===room.id){$('#message-body').value='';await roomMessages();if(activeRoom?.id===room.id)$('#private-scroll').scrollTop=$('#private-scroll').scrollHeight}refreshRooms();return}
   $('#message-status').textContent='';const id=crypto.randomUUID();
   const r=await sb.from('nex_messages').insert({id,recipient_id:p.id,body});if(r.error)throw r.error;
   if(peer?.id===p.id&&user?.id===u.id){$('#message-body').value='';await messages();if(peer?.id===p.id)$('#private-scroll').scrollTop=$('#private-scroll').scrollHeight}refresh();
  }
 }catch(e){if(formId==='message-form')$('#message-status').textContent=errText(e);else error(errText(e))}
 finally{busy=false;if(btn)btn.disabled=false}
});
$('#chat-search').addEventListener('input',()=>{if(unlocked){searchPeople();renderChats()}});
dialog.addEventListener('click',e=>{if(e.target===dialog&&dialog.parentElement===document.body&&!enrollment&&!issuedCodes)dialog.close()});
dialog.addEventListener('cancel',e=>{if(enrollment||issuedCodes)e.preventDefault()});
dialog.addEventListener('close',()=>{if(!dialog.open){stopScanner();$('#account-content').textContent='';if(dialog.parentElement!==document.body)document.body.append(dialog)}});
window.addEventListener('popstate',()=>{if((peer||activeRoom)&&location.hash!=='#dm')closePeer()});
$('#message-body').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();$('#message-form').requestSubmit()}});
document.addEventListener('change',e=>{const name=e.target.dataset.notification;if(!name)return;const prefs=notificationPrefs();prefs[name]=e.target.checked;saveNotificationPrefs(prefs);if(name==='preview')syncPushPrefs(callPush,prefs).catch(()=>{})});
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='nex-open'&&typeof e.data.target==='string'){if(unlocked)openTarget(e.data.target);else pendingTarget=e.data.target}});
document.addEventListener('change',async e=>{
 if(e.target.name==='remove_photo'&&$('#post-preview'))$('#post-preview').hidden=e.target.checked||!$('#post-preview').src;
 if(e.target.id==='avatar-file'&&e.target.files?.[0]){e.target.form.elements.remove_avatar.checked=false;try{const value=await encodeAvatar(e.target.files[0]);const a=$('.profile-editor .person-avatar');if(a)a.innerHTML='<img alt="" src="'+esc(value)+'">'}catch{error('Не удалось прочитать изображение. Выберите JPG или PNG.')}}
});
boot();
