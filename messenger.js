import {packs,poses,stickerLabel,stickerArt,renderSticker,isSticker} from './stickers.js?v=90';
import {badge} from './identity.js?v=90';
import {posts,replacePosts} from './news.js?v=90';
import {notificationPrefs,saveNotificationPrefs,notice,incoming,playTone,activeSubscription,pushSupported,enablePush,disablePush,syncPushPrefs,randomHex,qrImage} from './extras.js?v=90';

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
 dialog.scrollTop=0;$('#account-content').innerHTML='<div class="modal-head"><button class="icon-btn back-settings" data-action="settings" aria-label="Настройки">‹</button><h2>'+esc(title)+'</h2><button class="icon-btn" data-nex="close" aria-label="Закрыть">×</button></div>'+body;
 if(!dialog.open)dialog.showModal();
}
const field=(label,name,type,extra='')=>'<label class="form-field">'+label+'<input name="'+name+'" type="'+type+'" '+extra+' required></label>';
const submit=t=>'<button class="form-primary" type="submit">'+t+'</button><p class="form-error" id="account-error" role="alert"></p>';
const alt=(action,title)=>'<button type="button" class="form-alt" data-nex="'+action+'">'+title+'</button>';
const idField=(v='')=>'<label class="form-field">Уникальный @ID<div class="username-input"><span>@</span><input name="username" type="text" pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="your_id" value="'+esc(v)+'" required></div></label><p class="auth-note">От 3 до 24 символов: латинские буквы, цифры и _ . Другие пользователи смогут найти вас по этому ID.</p>';
const codeField=()=>field('Код подтверждения','code','text','inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000"');
const authEmail='autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@example.com"';
function welcome(){
 modal('Добро пожаловать в NEX','<p class="gate-copy">Создайте аккаунт, чтобы найти друзей и начать общаться.</p><button class="form-primary" data-nex="signup">Зарегистрироваться</button><button class="secondary-primary" data-nex="login">Войти</button>'+(handheld()?'':alt('qr','Вход по QR-коду')));
 $('#gate-content').insertAdjacentHTML('afterbegin','<div class="welcome-pal">'+stickerArt(0,0,true)+'</div>');
}
function auth(mode='login',prefill=''){qrRun++;
 if(!sb){modal('Нет подключения','<p class="gate-copy">Не удалось подключиться к сервису авторизации.</p><button class="form-primary" data-nex="retry">Повторить</button>');return;}
 if(mode==='signup')modal('Создать аккаунт','<p class="gate-copy">Ваш профиль и переписки будут доступны после регистрации.</p><form id="nex-signup">'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" placeholder="Как вас зовут"')+idField()+field('Электронная почта','email','email',authEmail)+field('Пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Зарегистрироваться')+'</form>'+alt('login','Уже есть аккаунт? Войти'));
 else if(mode==='reset')modal('Восстановление пароля','<form id="nex-reset">'+field('Электронная почта','email','email',authEmail)+submit('Отправить ссылку')+'</form>'+alt('login','Вернуться ко входу'));
 else modal('Войти в NEX','<p class="gate-copy">Введите почту и пароль своего аккаунта.</p><form id="nex-login">'+field('Электронная почта','email','email',authEmail+' value="'+esc(prefill)+'"')+field('Пароль','password','password','autocomplete="current-password"')+submit('Войти')+'</form>'+alt('signup','Создать аккаунт')+alt('recover','Забыли пароль?')+(handheld()?'':alt('qr','Вход по QR-коду')));
}
const statuses=['На связи','На работе','За рулём','На учёбе','В наушниках','Отвечу позже','Не беспокоить','В отпуске','Без статуса'];
function profileForm(edit=false){
 modal(edit?'Редактировать профиль':'Завершите регистрацию','<form id="nex-profile"><div class="profile-editor">'+avatar(profile,'profile-avatar')+'<label class="photo-pick">Выбрать фото<input type="file" id="avatar-file" name="avatar_file" accept="image/*"></label><label class="profile-remove"><input type="checkbox" name="remove_avatar"> Удалить фото</label></div>'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" value="'+esc(profile?.display_name||'')+'"')+idField(profile?.username||'')+'<label class="form-field">Статус<input name="status_text" maxlength="60" placeholder="Например: На связи" value="'+esc(profile?.status_text||'')+'"></label><div class="status-picks">'+statuses.map(t=>'<button type="button" data-nex="pick-status" data-value="'+esc(t==='Без статуса'?'':t)+'">'+esc(t)+'</button>').join('')+'</div><label class="form-field">О себе<textarea name="bio" maxlength="180" rows="3" placeholder="Расскажите о себе">'+esc(profile?.bio||'')+'</textarea></label><div class="form-field">Цвет профиля<div class="profile-colors">'+['violet','blue','teal','rose','amber','slate'].map(c=>'<label class="color-pick" data-profile-color="'+c+'"><input type="radio" name="profile_color" value="'+c+'" '+(avatarColor(profile)===c?'checked':'')+'><span></span></label>').join('')+'</div></div>'+submit('Сохранить профиль')+'</form>'+(!edit?alt('logout','Выйти из аккаунта'):alt('account','Назад')));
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
 modal('Новый чат','<div class="create-options"><button class="setting-row" data-nex="create-group"><span class="create-icon">+</span> Новая группа <span>›</span></button><button class="setting-row" data-nex="create-channel"><span class="create-icon">◉</span> Новый канал <span>›</span></button></div><button class="setting-row" data-nex="contacts">Найти по контактам <span>›</span></button><p class="auth-note">Введите уникальный @ID пользователя NEX, чтобы написать ему.</p><form id="nex-find">'+field('ID пользователя','username','text','placeholder="@your_id" autocomplete="off" autocapitalize="none" spellcheck="false"')+submit('Найти пользователя')+'</form><div id="search-results"></div>');
}
async function security(){
 if(!unlocked)return;
 modal('Безопасность','<p class="auth-note">Загрузка настроек безопасности…</p>');
 try{
   const r=await sb.auth.mfa.listFactors();if(r.error)throw r.error;
   if(!unlocked||!dialog.open)return;
   const factors=r.data.totp.filter(f=>f.status==='verified');
   modal('Безопасность','<div class="security-status"><span class="security-dot '+(factors.length?'enabled':'')+'"></span><div><strong>Двухфакторная аутентификация</strong><small>'+(factors.length?'Включена — код нужен при входе':'Выключена')+'</small></div></div><p class="auth-note">Используйте Google Authenticator, Microsoft Authenticator или приложение «Пароли» на iPhone. Код меняется каждые 30 секунд.</p>'+factors.map(f=>'<div class="factor-row"><span>'+esc(f.friendly_name||'Authenticator')+'</span><button type="button" class="danger" data-nex="remove-factor" data-id="'+esc(f.id)+'">Удалить</button></div>').join('')+'<button class="form-primary" data-nex="enroll">'+(factors.length?'Добавить резервное приложение':'Подключить 2FA')+'</button><p class="auth-note">Добавьте резервный способ до потери доступа к основному приложению. Не передавайте код настройки другим людям.</p><button class="setting-row" data-nex="recovery-codes">Коды восстановления <span>›</span></button><button class="setting-row" data-nex="change-password">Изменить пароль <span>›</span></button><button class="setting-row" data-nex="account">Мой профиль <span>›</span></button><p class="form-error" id="account-error" role="alert"></p>');
 }catch(e){modal('Безопасность','<p class="form-error">'+esc(errText(e))+'</p>'+alt('security','Повторить')+alt('account','Назад'));}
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
 modal('Изменить пароль','<form id="nex-new-password">'+field('Новый пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Сохранить пароль')+'</form>'+(!unlocked?alt('logout','Выйти'):alt('security','Назад')));
}
let previousDM='',previousRooms='';
function renderChats(){const q=$('#chat-search').value.trim().toLowerCase(),folder=document.querySelector('.folder.active')?.dataset.action||'all';const visible=folder!=='all'?[]:chats.filter(c=>(c.person.display_name+' @'+c.person.username+' '+c.last.body).toLowerCase().includes(q));const rendered=visible.map(c=>'<button class="chat-row real-chat '+(peer?.id===c.person.id&&root.classList.contains('dm-mode')?'selected':'')+'" data-nex="peer" data-id="'+esc(c.person.id)+'">'+avatar(c.person)+'<span class="chat-copy"><span class="chat-top"><span class="channel-name">'+esc(c.person.display_name)+verified(c.person)+'</span><time>'+esc(clock(c.last.created_at))+'</time></span><span class="chat-bottom"><span>'+esc((c.last.sender_id===user?.id?'Вы: ':'')+c.last.body)+'</span></span></span></button>').join('');if(rendered!==previousDM){$('#real-chats').innerHTML=rendered;previousDM=rendered}const count=renderRoomList(folder,q);const official=!$('#channel-row').hidden;$('.count').textContent=String(visible.length+count+(official?1:0));$('#empty-search').hidden=official||visible.length+count>0}
async function refresh(){if(!profile||!user)return;if(refreshing){dmPending=true;return}refreshing=true;const g=generation,u=user.id;try{const {data,error:e}=await sb.from('nex_messages').select('id,sender_id,recipient_id,body,created_at').order('created_at',{ascending:false}).limit(300);if(e)throw e;if(g!==generation)return;const map=new Map();for(const m of data){const id=m.sender_id===u?m.recipient_id:m.sender_id;if(!map.has(id))map.set(id,m)}const ids=[...map.keys()];let people=[];if(ids.length){const r=await sb.from('nex_profiles').select(columns).in('id',ids);if(r.error)throw r.error;people=r.data}if(g!==generation)return;const byId=new Map(people.map(p=>[p.id,p]));
if(peer&&byId.has(peer.id)){
 const next=byId.get(peer.id);
 if(JSON.stringify(next)!==JSON.stringify(peer)){
 peer=next;$('#peer-avatar').innerHTML=avatarInner(peer);$('#peer-avatar').dataset.profileColor=avatarColor(peer);$('#peer-name').innerHTML=esc(peer.display_name)+verified(peer);$('#peer-username').textContent=peer.is_official?'Официальный аккаунт NEX':peer.status_text||'@'+peer.username}
}
chats=ids.filter(id=>byId.has(id)).map(id=>({person:byId.get(id),last:map.get(id)}));renderChats();if(peer&&root.classList.contains('dm-mode'))await messages();label('Подключено к NEX')}catch(e){if(g===generation)label('Нет связи с сервером')}finally{refreshing=false;if(dmPending){dmPending=false;refresh()}}}
const removeIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6"/></svg>';
const removeButton=m=>m.sender_id===user.id?'<button type="button" class="erase-message" data-nex="erase-message" data-id="'+esc(m.id)+'" aria-label="Удалить сообщение">'+removeIcon+'</button>':'';
let threadRevision=0,dmPending=false,roomsPending=false;
function mergeThread(html){
 if(html===lastRender)return;
 const box=$('#private-scroll'),list=$('#private-messages'),bottom=box.scrollHeight-box.scrollTop-box.clientHeight<100;
 const template=document.createElement('template');template.innerHTML=html;
 const old=new Map([...list.children].map(n=>[n.dataset.message,n]));
 let current=list.firstElementChild;
 for(const node of [...template.content.children]){
  const match=old.get(node.dataset.message);
  const keep=match&&match.isEqualNode(node)?match:node;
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
 if(room){if([...roomLast.values()].some(m=>m.id===id))refreshRooms()}
 else if(chats.some(c=>c.last.id===id))refresh();
}
async function messages(){const seq=++threadRevision,p=peer,u=user,g=generation;if(!p||!u)return;const {data,error:e}=await sb.from('nex_messages').select('id,sender_id,recipient_id,body,created_at').or('and(sender_id.eq.'+u.id+',recipient_id.eq.'+p.id+'),and(sender_id.eq.'+p.id+',recipient_id.eq.'+u.id+')').order('created_at',{ascending:false}).limit(100);if(seq!==threadRevision||g!==generation||peer?.id!==p.id)return;if(e){$('#message-status').textContent=errText(e);return}const html=data.slice().reverse().map(m=>'<div data-message="'+esc(m.id)+'" class="private-msg '+(m.sender_id===u.id?'out':'')+'"><div class="private-bubble '+(isSticker(m.body)?'sticker-bubble':'')+'">'+(renderSticker(m.body)||esc(m.body))+removeButton(m)+'<time>'+esc(clock(m.created_at))+'</time></div></div>').join('')||'<div class="empty-search">Начните разговор</div>';mergeThread(html)}
let currentPack=0;
function closeStickers(){
 $('#sticker-panel').hidden=true;$('#sticker-panel').replaceChildren();$('.sticker-toggle').setAttribute('aria-expanded','false');
}
function openStickers(p=currentPack){
 if(!unlocked||(!peer&&!activeRoom)||$('#private-compose').hidden||!packs[p])return;
 currentPack=p;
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
  if(room)refreshRooms();else refresh();
 }catch(e){if(g===generation)$('#message-status').textContent=errText(e)}
}
$('#message-body').addEventListener('focus',closeStickers);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeStickers()});
function openPeer(p){closeStickers();if(!p||!profile)return;activeRoom=null;$('#private-compose').hidden=false;$('#private-note').textContent='Личная переписка · доступ только участникам';peer=p;lastRender='';$('#message-body').value='';$('#message-status').textContent='';$('#peer-avatar').innerHTML=avatarInner(p);$('#peer-avatar').dataset.profileColor=avatarColor(p);$('#peer-name').innerHTML=esc(p.display_name)+verified(p);$('#peer-username').textContent=p.is_official?'Официальный аккаунт NEX':p.status_text||'@'+p.username;$('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');if(dialog.open)dialog.close();if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();messages()}
function closePeer(){closeStickers();peer=null;activeRoom=null;$('#private-compose').hidden=false;lastRender='';root.classList.remove('dm-mode','in-chat');$('#private-messages').textContent='';$('#message-body').value='';if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);renderChats()}

let rooms=[],roomLast=new Map(),activeRoom=null,roomRefreshing=false,issuedCodes=null,recoveryChecked=false,qrRun=0,qrLink='',seenIncoming=new Set(),pendingTarget=null;
let pairClaim=null;
try{
 const hash=location.hash.slice(1);
 if(hash.startsWith('pair=')){const [id,scan]=hash.slice(5).split('.');if(/^[0-9a-f-]{36}$/i.test(id)&&/^[0-9a-f]{48}$/i.test(scan))pairClaim={id,scan};history.replaceState(null,'',location.pathname+location.search)}
 else if(hash.startsWith('notify=')){pendingTarget=decodeURIComponent(hash.slice(7));history.replaceState(null,'',location.pathname+location.search)}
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
  if(!auto)modal('Коды восстановления','<div class="security-status"><span class="security-dot enabled"></span><div><strong>Осталось кодов: '+Number(result.remaining)+'</strong><small>Каждый действует только один раз</small></div></div><p class="auth-note">Коды показываются только при создании. Вводите код вместе с вашим @ID, если забудете пароль. Подключённая 2FA при этом остаётся включённой.</p><button class="setting-row" data-nex="regenerate-codes">Создать новые коды <span>›</span></button>'+alt('security','Назад'));
  else await showPairOrTarget();
 }catch(e){if(!auto)modal('Коды восстановления','<p class="form-error">Не удалось загрузить коды. Повторите попытку.</p>'+alt('recovery-codes','Повторить')+alt('security','Назад'));else{notice('Безопасность NEX','Откройте настройки безопасности, чтобы получить коды восстановления.',()=>recoveryPanel(),{quiet:true});await showPairOrTarget()}}
}
function showCodes(){
 modal('Сохраните три кода','<p class="auth-note">Они помогут восстановить пароль. Каждый код одноразовый. Никому их не передавайте — повторно показать эти коды невозможно.</p><div class="recovery-list">'+issuedCodes.map((c,i)=>'<div><span>'+String(i+1)+'</span><code>'+esc(c)+'</code></div>').join('')+'</div><button class="secondary-primary" data-nex="copy-codes">Скопировать все коды</button><button class="form-primary" data-nex="ack-codes">Я сохранил коды</button>');
 dialog.classList.add('codes-open');
}
function recoveryForm(){
 modal('Восстановление пароля','<p class="gate-copy">Введите свой @ID и один из трёх кодов восстановления.</p><form id="nex-recover">'+field('Ваш @ID','username','text','placeholder="@your_id" autocomplete="off" autocapitalize="none"')+field('Код восстановления','code','text','autocomplete="off" autocapitalize="characters" maxlength="40" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"')+field('Новый пароль','password','password','minlength="8" maxlength="72" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" maxlength="72" autocomplete="new-password"')+submit('Изменить пароль')+'</form>'+alt('login','Назад ко входу')+alt('reset','Восстановление по почте'));
}
let desktopPair=null;
async function startQR(){
 desktopPair=null;qrLink='';
 if(handheld()){auth('login');return}
 const run=++qrRun,id=crypto.randomUUID(),scan=randomHex(24),pc=randomHex(24);
 modal('Вход по QR-коду','<p class="gate-copy">Откройте камеру телефона, на котором уже вошли в NEX. Подтвердите подключение на телефоне. Затем введите пароль здесь, на компьютере.</p><div id="qr-wait" class="qr-card">Создаём код…</div><p id="account-error" class="form-error" role="alert"></p>'+alt('copy-qr','Скопировать ссылку')+alt('login','Вход по почте'));
 try{
  await callSecurity('pair_create',{id,scan,pc},false);if(run!==qrRun||!$('#qr-wait'))return;
  qrLink=REDIRECT+'#pair='+id+'.'+scan;
  try{const img=await qrImage(qrLink);if(run!==qrRun||!$('#qr-wait'))return;const el=document.createElement('img');el.src=img;el.alt='QR-код входа в NEX';$('#qr-wait').replaceChildren(el)}catch{$('#qr-wait').textContent='QR-код не загрузился. Скопируйте ссылку и откройте её на телефоне.'}
  const tick=async()=>{
   if(run!==qrRun||!$('#qr-wait'))return;
   try{const res=await callSecurity('pair_poll',{id,pc},false);
    if(run!==qrRun||!$('#qr-wait'))return;
    if(res.username){
     qrRun++;desktopPair={id,pc};
     modal('Вход на компьютере','<p class="gate-copy">Телефон подтвердил аккаунт @'+esc(res.username)+'. Введите пароль для входа.</p><form id="nex-desktop-login">'+field('Пароль','password','password','autocomplete="current-password" maxlength="256"')+submit('Войти')+'</form>'+alt('qr','Новый QR-код')+alt('login','Вход по почте'));return
    }
    setTimeout(tick,2500);
   }catch(e){if(run===qrRun&&$('#qr-wait')){$('#qr-wait').textContent='Срок действия кода истёк или соединение прервано.';error('Создайте новый QR-код.');$('#qr-wait').insertAdjacentHTML('afterend','<button class="secondary-primary" data-nex="qr">Новый QR-код</button>')}}
  };setTimeout(tick,2000);
 }catch(e){error(errText(e))}
}
async function showPairOrTarget(){
 if(!unlocked||issuedCodes)return;
 if(pairClaim){
  modal('Подключить компьютер?','<p class="auth-note">Подтвердите подключение @'+esc(profile.username)+', только если вы сами открыли этот код на своём компьютере. Пароль вводится на ПК.</p><form id="nex-pair-approve">'+submit('Подтвердить подключение')+'</form>'+alt('pair-cancel','Отменить'));return;
 }
 if(pendingTarget){const target=pendingTarget;pendingTarget=null;await openTarget(target)}
}
let scannerStream=null,scannerRun=0,scannerFrame=0;
function stopScanner(){scannerRun=(scannerRun||0)+1;if(scannerFrame)cancelAnimationFrame(scannerFrame);scannerFrame=0;scannerStream?.getTracks().forEach(t=>t.stop());scannerStream=null}
function parsePair(raw){try{const u=new URL(String(raw).trim());if(u.origin!==new URL(REDIRECT).origin||u.pathname!==new URL(REDIRECT).pathname)return null;const m=u.hash.match(/^#pair=([a-f0-9-]{36})\.([a-f0-9]{48})$/i);return m?{id:m[1],scan:m[2]}:null}catch{return null}}
function acceptPair(raw){const p=parsePair(raw);if(!p){error('Это не QR-код входа NEX.');return false}pairClaim=p;stopScanner();showPairOrTarget();return true}
async function scanQR(){
 modal('Сканер NEX','<div class="scanner-view"><video id="scanner-video" playsinline muted></video><span></span></div><p class="auth-note" id="scan-status">Разрешите доступ к камере и наведите её на QR-код компьютера.</p><form id="nex-pair-link">'+field('Или вставьте ссылку QR-кода','link','url','placeholder="https://…"')+submit('Продолжить')+'</form>'+alt('devices','Назад'));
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
 }catch{if(run===scannerRun){stopScanner();const el=$('#scan-status');if(el)el.textContent='Камера недоступна. Можно отсканировать код обычной камерой телефона или вставить ссылку.'}}
}
function devices(){modal('Устройства','<div class="device-card"><span>▣</span><div><strong>Текущее устройство</strong><small>Активный сеанс</small></div></div><p class="auth-note">На компьютере откройте вход по QR-коду. Отсканируйте код телефоном и подтвердите подключение. Введите пароль на компьютере.</p>'+(handheld()?'<button class="form-primary" data-nex="scan-qr">Сканировать QR-код</button>':'')+'<button class="setting-row" data-nex="security">Защита аккаунта <span>›</span></button><button class="setting-row danger" data-nex="logout-other">Завершить другие сеансы</button><p class="form-error" id="account-error" role="status"></p>')}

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
 modal(post?'Редактировать публикацию':'Новая публикация','<div class="official-publish-as"><img src="./icons/icon.svg?v=90" alt=""><span><strong>NEX '+badge('Официальный канал NEX')+'</strong><small>Публикация от имени канала</small></span></div><form id="nex-official-post">'+(post?'<input type="hidden" name="id" value="'+esc(post.id)+'">':'')+'<label class="form-field">Заголовок <small>необязательно</small><input type="text" name="title" maxlength="120" placeholder="Например, обновление NEX" value="'+esc(post?.title||'')+'"></label><label class="photo-pick">Добавить или заменить фото<input type="file" id="post-file" name="photo" accept="image/*"></label><img class="post-photo" id="post-preview" alt="Предпросмотр" hidden><label class="profile-remove"><input type="checkbox" name="remove_photo"> Убрать фото</label><label class="form-field">Текст публикации<textarea name="body" rows="6" maxlength="8000" placeholder="Расскажите о новостях…">'+esc(post?.body||'')+'</textarea></label><p class="auth-note">Запись увидят все зарегистрированные пользователи мессенджера.</p>'+submit(post?'Сохранить изменения':'Опубликовать')+'</form>'+alt('close','Отмена'));
 if(post?.photo_version){const el=$('#post-preview');el.dataset.id=post.id;el.dataset.photo=post.photo_version;el.hidden=false;loadPhoto(el)}
}
function officialDelete(id){
 if(!canPublish()||!posts.some(p=>p.id===String(id)))return;
 modal('Удалить публикацию?','<p class="auth-note">Публикация исчезнет из официального канала у всех пользователей. Это действие нельзя отменить.</p><form id="nex-official-delete"><input type="hidden" name="id" value="'+esc(id)+'">'+submit('Удалить публикацию')+'</form>'+alt('close','Отмена'));
}
async function refreshRooms(){
 if(!unlocked)return;if(roomRefreshing){roomsPending=true;return}roomRefreshing=true;const g=generation;
 try{
  const r=await sb.from('nex_rooms').select('id,owner_id,kind,title,description,created_at').order('created_at',{ascending:false});
  if(r.error)throw r.error;if(g!==generation)return;rooms=r.data||[];
  const result=await sb.from('nex_room_messages').select('id,room_id,body,sender_id,created_at').order('created_at',{ascending:false}).limit(300);if(result.error)throw result.error;if(g!==generation)return;
  const last=new Map();for(const m of result.data||[])if(!last.has(m.room_id))last.set(m.room_id,m);roomLast=last;
  if(activeRoom&&!rooms.some(r=>r.id===activeRoom.id))closePeer();
  renderChats();if(activeRoom)await roomMessages();
 }catch{}finally{roomRefreshing=false;if(roomsPending){roomsPending=false;refreshRooms()}}
}
function renderRoomList(folder,q){
 const visible=rooms.filter(r=>(folder==='all'||(folder==='groups'&&r.kind==='group')||(folder==='channels'&&r.kind==='channel'))&&(r.title+' '+(roomLast.get(r.id)?.body||'')).toLowerCase().includes(q));
 const rendered=visible.map(r=>{const m=roomLast.get(r.id);return '<button class="chat-row real-chat '+(activeRoom?.id===r.id?'selected':'')+'" data-nex="room" data-id="'+esc(r.id)+'"><span class="person-avatar '+(r.kind==='channel'?'channel-avatar':'group-avatar')+'">'+esc(initials(r.title))+'</span><span class="chat-copy"><span class="chat-top"><span class="channel-name">'+esc(r.title)+'</span><time>'+esc(clock(m?.created_at||r.created_at))+'</time></span><span class="chat-bottom"><span>'+esc(m?.body||roomLabel(r))+'</span></span></span></button>'}).join('');
 if(previousRooms!==rendered){$('#room-chats').innerHTML=rendered;previousRooms=rendered}
 return visible.length;
}
let pickedMembers=new Map(),contactMatches=new Map(),contactDestination='chat',roomDraft=null;
function memberPicker(){return '<label class="form-field">Добавить по @ID<textarea name="usernames" rows="2" placeholder="@alex, @maria"></textarea></label><button type="button" class="secondary-primary" data-nex="pick-contacts">Выбрать из контактов</button><div id="picked-members">'+[...pickedMembers.values()].map(p=>'<span class="member-chip">'+esc('@'+p.username)+' <button type="button" data-nex="unpick" data-id="'+esc(p.id)+'" aria-label="Убрать">×</button></span>').join('')+'</div>'}
function createRoom(kind,resume=false){
 if(!resume){pickedMembers.clear();roomDraft=null}
 modal(kind==='channel'?'Создать канал':'Создать группу','<form id="nex-create-room"><input type="hidden" name="kind" value="'+kind+'">'+field('Название','title','text','maxlength="70" placeholder="Название" value="'+esc(roomDraft?.title||'')+'"')+memberPicker()+'<p class="auth-note">'+(kind==='channel'?'Публиковать сообщения сможет создатель.':'Участники смогут общаться друг с другом.')+'</p>'+submit('Создать')+'</form>'+alt('find','Назад'));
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
function normalizePhone(v){let raw=String(v||'').trim(),n=raw.replace(/[^0-9+]/g,'');if(/^8[0-9]{10}$/.test(n))n='+7'+n.slice(1);return /^\+[1-9][0-9]{7,14}$/.test(n)?n:''}
function contactPanel(destination='chat'){
 contactDestination=destination;contactMatches.clear();
 modal('Контакты NEX','<p class="auth-note">Найдите друзей, которые подтвердили свой номер и включили поиск. NEX отправляет только выбранные номера, не имена.</p><button class="form-primary" type="button" data-nex="contact-picker">Выбрать контакты телефона</button><label class="photo-pick contact-file">Импортировать файл контактов (.vcf)<input type="file" id="contact-file" accept=".vcf,text/vcard,text/x-vcard"></label><form id="nex-contacts-search"><label class="form-field">Номера телефонов<textarea name="phones" rows="3" placeholder="+7 999 123-45-67" required></textarea></label><p class="auth-note">До 30 номеров, каждый на новой строке или через запятую. Проверьте список перед поиском.</p>'+submit('Найти в NEX')+'</form><div id="contact-results"></div>'+(destination==='chat'?alt('phone-settings','Мой номер и видимость')+'<button class="form-alt" data-nex="find">Поиск по @ID</button>':alt('return-members','Вернуться к участникам')));
}
async function phoneSettings(){
 modal('Поиск по телефону','<p class="auth-note">Ваш номер не отображается в профиле. Друзья, которые уже знают его, смогут найти ваш аккаунт только после подтверждения SMS и вашего согласия.</p><div id="phone-status" class="device-card">Проверяем настройки…</div><form id="nex-phone-start">'+field('Номер телефона','phone','tel','placeholder="+7 999 123-45-67" autocomplete="tel"')+'<label class="switch-row"><span>Разрешить поиск моего профиля по этому номеру после подтверждения</span><input type="checkbox" name="consent" required></label>'+submit('Отправить SMS-код')+'</form><button class="setting-row danger" data-nex="phone-hide">Отключить поиск по номеру</button>'+alt('account','Назад'));
 try{const r=await callSecurity('contacts_status');if($('#phone-status')){const el=$('#phone-status');el.textContent=r.published?'Поиск по номеру включён':'Поиск по номеру выключен';if(r.canRestore&&!r.published)el.insertAdjacentHTML('beforeend','<button class="text-btn" data-nex="phone-show">Включить снова</button>')}}catch{if($('#phone-status'))$('#phone-status').textContent='Не удалось проверить статус'}
}
function returnMembers(){if(contactDestination==='create'&&roomDraft)createRoom(roomDraft.kind,true);else if(contactDestination==='invite')roomInfo(true);else find()}

function openRoom(r){closeStickers();
 if(!r||!unlocked)return;
 peer=null;activeRoom=r;lastRender='';$('#message-body').value='';$('#message-status').textContent='';
 $('#peer-avatar').textContent=initials(r.title);delete $('#peer-avatar').dataset.profileColor;$('#peer-name').textContent=r.title;$('#peer-username').textContent=roomLabel(r);
 $('#private-note').textContent=r.kind==='channel'?'Канал · публикации создателя':'Групповая переписка';
 $('#private-compose').hidden=r.kind==='channel'&&r.owner_id!==user.id;
 $('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';
 root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');if(dialog.open)dialog.close();
 if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();roomMessages();
}
async function roomMessages(){
 const seq=++threadRevision,r=activeRoom,g=generation;if(!r||!unlocked)return;
 const q=await sb.from('nex_room_messages').select('id,room_id,sender_id,body,created_at').eq('room_id',r.id).order('created_at',{ascending:false}).limit(100);
 if(q.error||g!==generation||activeRoom?.id!==r.id)return;
 const ids=[...new Set(q.data.map(m=>m.sender_id))];let people=new Map();
 if(ids.length){const p=await sb.from('nex_profiles').select(columns).in('id',ids);if(!p.error)people=new Map(p.data.map(x=>[x.id,x]))}
 if(seq!==threadRevision||g!==generation||activeRoom?.id!==r.id)return;
 const html=q.data.slice().reverse().map(m=>{const own=m.sender_id===user.id,p=people.get(m.sender_id);return '<div data-message="'+esc(m.id)+'" class="private-msg '+(own?'out':'')+'"><div class="private-bubble '+(isSticker(m.body)?'sticker-bubble':'')+'">'+(!own&&r.kind==='group'?'<strong class="bubble-sender">'+esc(p?.display_name||'Участник')+verified(p)+'</strong>':'')+(renderSticker(m.body)||esc(m.body))+removeButton(m)+'<time>'+esc(clock(m.created_at))+'</time></div></div>'}).join('')||'<div class="empty-search">'+(r.kind==='channel'?'Публикаций пока нет':'Начните разговор')+'</div>';
 mergeThread(html)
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
 const g=generation,p=await sb.from('nex_profiles').select(columns).eq('id',m.sender_id).maybeSingle();
 if(g!==generation||!unlocked)return;
 const name=p.data?.display_name||'NEX';
 if(kind==='room'){const r=rooms.find(x=>x.id===m.room_id);if(r)incoming(r.title,name+': '+m.body,()=>openRoom(r))}
 else incoming(name,m.body,()=>{if(p.data)openPeer(p.data)});
}

function clearChats(){closeStickers();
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
  channel=sb.channel('nex-'+id+'-'+g)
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
  setInterval(()=>{if(document.visibilityState==='visible'&&unlocked){refresh();refreshRooms();refreshOfficialPosts()}},5000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&unlocked){refresh();refreshRooms();refreshOfficialPosts()}});
 }catch(e){modal('NEX недоступен','<p class="gate-copy">Не удалось подключиться к сервису. Проверьте интернет и повторите.</p><button class="form-primary" data-nex="retry">Повторить</button>')}
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.action==='open'&&unlocked){closeStickers();
  if(peer||activeRoom){peer=null;activeRoom=null;lastRender='';root.classList.remove('dm-mode');if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search)}
  root.classList.add('in-chat');renderChats();return
 }
 if(['all','groups','channels'].includes(b.dataset.action)&&unlocked){renderChats();return}
 const a=b.dataset.nex;if(!a||busy)return;
 if(!unlocked&&!['signup','login','reset','recover','qr','copy-qr','logout','retry','retry-session'].includes(a))return;
 try{
  switch(a){
   case'retry':location.reload();break;
   case'retry-session':await syncSession(await currentSession());break;
   case'stickers':if($('#sticker-panel').hidden)openStickers();else closeStickers();break;
   case'pack':openStickers(Number(b.dataset.pack));break;
   case'send-sticker':await sendSticker(Number(b.dataset.pose));break;
   case'account':account();break;
   case'erase-message':{
    modal('Удалить сообщение?','<p class="auth-note">Сообщение исчезнет у всех участников. Восстановить его нельзя.</p><form id="nex-erase"><input type="hidden" name="id" value="'+esc(b.dataset.id)+'"><input type="hidden" name="kind" value="'+(activeRoom?'room':'dm')+'">'+submit('Удалить у всех')+'</form>'+alt('close','Отмена'));break
   }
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
   case'copy-qr':if(qrLink)await navigator.clipboard.writeText(qrLink);break;
   case'scan-qr':await scanQR();break;
   case'contacts':contactPanel();break;
   case'phone-settings':await phoneSettings();break;
   case'phone-hide':await callSecurity('contacts_hide');await phoneSettings();break;
   case'phone-show':await callSecurity('contacts_show');await phoneSettings();break;
   case'contact-picker':{if(!navigator.contacts?.select){error('Этот браузер не предоставляет телефонную книгу. Импортируйте .vcf или введите номера вручную.');break}try{const list=await navigator.contacts.select(['tel'],{multiple:true});const numbers=[...new Set(list.flatMap(p=>p.tel||[]).map(normalizePhone).filter(Boolean))].slice(0,30);if($('#nex-contacts-search'))$('#nex-contacts-search [name=phones]').value=numbers.join('\n')}catch{error('Выбор контактов отменён или недоступен.')}break}
   case'pick-contacts':{const f=b.closest('form');roomDraft={kind:f.elements.kind?.value,title:f.elements.title?.value,usernames:f.elements.usernames?.value};contactPanel(f.id==='nex-create-room'?'create':'invite');break}
   case'unpick':pickedMembers.delete(b.dataset.id);b.closest('.member-chip')?.remove();break;
   case'return-members':returnMembers();break;
   case'contact-open':{const p=contactMatches.get(b.dataset.id);if(p)openPeer(p);break}
   case'contact-pick':{const p=contactMatches.get(b.dataset.id);if(p){if(pickedMembers.has(p.id)){pickedMembers.delete(p.id);b.textContent='Выбрать'}else if(pickedMembers.size<30){pickedMembers.set(p.id,p);b.textContent='Убрать'}}break}
   case'pair-cancel':pairClaim=null;dialog.close();break;
   case'recovery-codes':await recoveryPanel();break;
   case'regenerate-codes':modal('Новые коды восстановления','<p class="auth-note">Новые три кода аннулируют все прежние. Для подтверждения введите пароль аккаунта.</p><form id="nex-regenerate">'+field('Текущий пароль','password','password','autocomplete="current-password"')+submit('Создать новые коды')+'</form>'+alt('recovery-codes','Отмена'));break;
   case'copy-codes':if(issuedCodes)await navigator.clipboard.writeText(issuedCodes.join('\n'));break;
   case'ack-codes':issuedCodes=null;dialog.classList.remove('codes-open');dialog.close();await showPairOrTarget();break;
   case'devices':devices();break;
   case'logout-other':{const r=await sb.auth.signOut({scope:'others'});if(r.error)throw r.error;error('Другие сеансы завершены');break}
   case'notifications':await notifications();break;
   case'test-notification':notice('NEX','Так выглядит новое уведомление.',null);break;
   case'push-on':try{await enablePush(callPush,notificationPrefs());await notifications()}catch(e){error(e.message||'Не удалось включить уведомления.')}break;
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
   case'found':openPeer(found);break;
   case'back':closePeer();break;
  }
 }catch(e){error(errText(e))}finally{busy=false;b.disabled=false}
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(!form.id.startsWith('nex-')&&form.id!=='message-form')return;
 e.preventDefault();if(!sb||busy)return;
 if(!unlocked&&!['nex-desktop-login','nex-signup','nex-login','nex-reset','nex-recover','nex-new-password','nex-profile','nex-mfa'].includes(form.id))return;
 busy=true;const btn=form.querySelector('button[type=submit]');if(btn)btn.disabled=true;const d=new FormData(form);error('');
 try{
  if(form.id==='nex-signup'){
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
  }else if(form.id==='nex-erase'){
   const room=d.get('kind')==='room',id=d.get('id');
   const res=await sb.from(room?'nex_room_messages':'nex_messages').delete().eq('id',id).eq('sender_id',user.id).select('id').maybeSingle();
   if(res.error)throw res.error;
   dialog.close();forgetMessage(id,room);room?refreshRooms():refresh();
  }else if(form.id==='nex-official-post'){
   if(!canPublish())throw {code:'42501'};
   const title=String(d.get('title')||'').trim(),body=String(d.get('body')||'').trim(),id=d.get('id');const values={title,body};
   if(d.has('remove_photo'))values.photo=null;else if(d.get('photo')?.size)values.photo=await postImage(d.get('photo'));
   if(!body&&!values.photo&&!(id&&!d.has('remove_photo')&&posts.find(p=>p.id===id)?.photo_version)){error('Добавьте текст или фотографию.');return}
   const r=id?await sb.from('nex_official_posts').update(values).eq('id',id).select('id').single():await sb.from('nex_official_posts').insert(values).select('id').single();
   if(r.error)throw r.error;
   dialog.close();await refreshOfficialPosts(!id);notice('NEX',id?'Публикация обновлена':'Публикация отправлена в официальный канал',null,{quiet:true});
  }else if(form.id==='nex-official-delete'){
   if(!canPublish())throw {code:'42501'};
   const r=await sb.from('nex_official_posts').delete().eq('id',d.get('id')).select('id').single();if(r.error)throw r.error;
   dialog.close();await refreshOfficialPosts();notice('NEX','Публикация удалена',null,{quiet:true});
  }else if(form.id==='nex-login'){
   const r=await sb.auth.signInWithPassword({email:String(d.get('email')).trim(),password:d.get('password')});
   if(r.error)throw r.error;await syncSession(r.data.session);
  }else if(form.id==='nex-regenerate'){
   const r=await callSecurity('regenerate',{password:d.get('password')});issuedCodes=r.codes;showCodes();
  }else if(form.id==='nex-recover'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   await callSecurity('recover',{username:normalize(d.get('username')),code:d.get('code'),password:d.get('password')},false);
   modal('Пароль изменён','<p class="auth-note">Код использован. Войдите с новым паролем. Если была подключена 2FA, потребуется код из Authenticator.</p>'+alt('login','Войти'));
  }else if(form.id==='nex-pair-approve'){
   if(!pairClaim)return;await callSecurity('pair_approve',pairClaim);pairClaim=null;modal('Компьютер подключён','<p class="auth-note">Для завершения входа введите пароль на компьютере.</p>'+alt('close','Готово'));
  }else if(form.id==='nex-desktop-login'){
   if(!desktopPair||handheld())return;
   const tokens=await callSecurity('pair_finish',{...desktopPair,password:d.get('password')},false);
   if(!tokens.access_token)throw {code:'expired'};
   desktopPair=null;const login=await sb.auth.setSession(tokens);if(login.error)throw login.error;
   await syncSession(login.data.session);
  }else if(form.id==='nex-pair-link'){
   acceptPair(d.get('link'));
  }else if(form.id==='nex-phone-start'){
   const phone=normalizePhone(d.get('phone'));if(!phone||!d.has('consent')){error('Введите номер с международным кодом и подтвердите согласие.');return}
   const r=await sb.auth.updateUser({phone});if(r.error)throw r.error;
   modal('Подтвердите номер','<p class="auth-note">Введите SMS-код, отправленный на '+esc(phone)+'. Только после этого профиль станет доступен для поиска по номеру.</p><form id="nex-phone-confirm"><input type="hidden" name="phone" value="'+esc(phone)+'">'+codeField()+submit('Подтвердить номер')+'</form>'+alt('phone-settings','Назад'));
  }else if(form.id==='nex-phone-confirm'){
   await callSecurity('contacts_confirm',{phone:d.get('phone'),code:d.get('code')});await phoneSettings();
  }else if(form.id==='nex-contacts-search'){
   const raw=String(d.get('phones')).split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean),numbers=[...new Set(raw.map(normalizePhone))];
   if(!numbers.length||numbers.includes('')||numbers.length>30){error('Введите до 30 действительных номеров с международным кодом.');return}
   const r=await callSecurity('contacts_lookup',{phones:numbers});contactMatches=new Map((r.people||[]).map(p=>[p.id,p]));
   $('#contact-results').innerHTML=contactMatches.size?[...contactMatches.values()].map(p=>'<div class="member-row">'+avatar(p)+'<span><strong>'+esc(p.display_name)+verified(p)+'</strong><small>@'+esc(p.username)+'</small></span><button type="button" class="text-btn" data-nex="'+(contactDestination==='chat'?'contact-open':'contact-pick')+'" data-id="'+esc(p.id)+'">'+(contactDestination==='chat'?'Написать':pickedMembers.has(p.id)?'Убрать':'Выбрать')+'</button></div>').join(''):'<p class="empty-search">Среди выбранных номеров никто не найден.</p>';
  }else if(form.id==='nex-create-room'){
   const kind=d.get('kind'),title=String(d.get('title')).trim();if(!title||!['group','channel'].includes(kind))return;
   const ids=await resolveMembers(d.get('usernames'));
   const r=await sb.from('nex_rooms').insert({kind,title,description:''}).select().single();if(r.error)throw r.error;
   rooms.unshift(r.data);
   try{await addMembers(r.data,ids)}catch(e){openRoom(r.data);notice('Группа создана','Не удалось добавить всех участников. Добавьте их в информации о чате.',()=>roomInfo(),{quiet:true});refreshRooms();return}
   pickedMembers.clear();roomDraft=null;openRoom(r.data);refreshRooms();
  }else if(form.id==='nex-room-invite'){
   if(!activeRoom||activeRoom.owner_id!==user.id)return;const ids=await resolveMembers(d.get('usernames'));if(!ids.length){error('Выберите хотя бы одного пользователя.');return}await addMembers(activeRoom,ids);pickedMembers.clear();roomDraft=null;await roomInfo();
  }else if(form.id==='nex-reset'){
   const r=await sb.auth.resetPasswordForEmail(String(d.get('email')).trim(),{redirectTo:REDIRECT});if(r.error)throw r.error;
   modal('Проверьте почту','<p class="auth-note">Если аккаунт существует, придёт ссылка для восстановления пароля.</p>'+alt('login','Ко входу'));
  }else if(form.id==='nex-new-password'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   const r=await sb.auth.updateUser({password:d.get('password')});if(r.error)throw r.error;
   recovering=false;await syncSession(await currentSession());if(unlocked)modal('Пароль изменён','<p class="auth-note">Новый пароль сохранён.</p>'+alt('account','Мой профиль'));
  }else if(form.id==='nex-profile'){
   if(!user)return;
   const values={display_name:String(d.get('display_name')).trim(),username:normalize(d.get('username')),bio:String(d.get('bio')||'').trim(),status_text:String(d.get('status_text')||'').trim(),profile_color:String(d.get('profile_color')||'violet')};
   if(d.has('remove_avatar'))values.avatar_url='';else if(d.get('avatar_file')?.size)values.avatar_url=await encodeAvatar(d.get('avatar_file'));
   if(!validName(values.username)||!values.display_name){error('Укажите имя и допустимый уникальный @ID.');return}
   const r=profile?await sb.from('nex_profiles').update(values).eq('id',user.id):await sb.from('nex_profiles').insert(values);
   if(r.error)throw r.error;
   if(profile&&unlocked){
    Object.assign(profile,values);root.dataset.profileName=profile.display_name;root.dataset.profileId='@'+profile.username;root.dataset.profileAvatar=safeAvatar(profile);root.dataset.profileColor=avatarColor(profile);$('#account-btn').innerHTML=esc('@'+profile.username)+verified(profile);account();
   }else await syncSession(await currentSession());
  }else if(form.id==='nex-mfa'||form.id==='nex-enroll'){
   const factorId=form.id==='nex-enroll'?enrollment?.id:(d.get('factor')||mfaFactor);
   if(!factorId)return;const code=String(d.get('code')).trim();if(!/^\d{6}$/.test(code)){error('Введите 6 цифр.');return}
   const r=await sb.auth.mfa.challengeAndVerify({factorId,code});if(r.error)throw r.error;
   const wasEnrollment=form.id==='nex-enroll';enrollment=null;
   await syncSession(await currentSession());if(wasEnrollment&&unlocked)await security();
  }else if(form.id==='nex-find'){
   const name=normalize(d.get('username'));found=null;$('#search-results').textContent='';
   if(!validName(name)){error('Введите точный @ID пользователя.');return}
   const r=await sb.from('nex_profiles').select(columns).eq('username',name).neq('id',user.id).maybeSingle();if(r.error)throw r.error;
   found=r.data;if(!found){error('Пользователь не найден.');return}
   $('#search-results').innerHTML='<button class="search-result" type="button" data-nex="found">'+avatar(found)+'<span><strong>'+esc(found.display_name)+verified(found)+'</strong><small>@'+esc(found.username)+'</small></span><span class="search-write">Написать ›</span></button>';
  }else if(form.id==='message-form'){
   const p=peer,u=user,room=activeRoom,body=$('#message-body').value.trim();if((!p&&!room)||!u||!profile||!body)return;
   if(room){const res=await sb.from('nex_room_messages').insert({id:crypto.randomUUID(),room_id:room.id,body});if(res.error)throw res.error;if(activeRoom?.id===room.id){$('#message-body').value='';await roomMessages()}refreshRooms();return}
   $('#message-status').textContent='';const id=crypto.randomUUID();
   const r=await sb.from('nex_messages').insert({id,recipient_id:p.id,body});if(r.error)throw r.error;
   if(peer?.id===p.id&&user?.id===u.id){$('#message-body').value='';await messages()}refresh();
  }
 }catch(e){if(form.id==='message-form')$('#message-status').textContent=errText(e);else error(errText(e))}
 finally{busy=false;if(btn)btn.disabled=false}
});
$('#chat-search').addEventListener('input',()=>{if(unlocked)renderChats()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!enrollment&&!issuedCodes)dialog.close()});
dialog.addEventListener('cancel',e=>{if(enrollment||issuedCodes)e.preventDefault()});
dialog.addEventListener('close',()=>{if(!dialog.open){stopScanner();$('#account-content').textContent=''}});
window.addEventListener('popstate',()=>{if((peer||activeRoom)&&location.hash!=='#dm')closePeer()});
$('#message-body').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();$('#message-form').requestSubmit()}});
document.addEventListener('change',e=>{const name=e.target.dataset.notification;if(!name)return;const prefs=notificationPrefs();prefs[name]=e.target.checked;saveNotificationPrefs(prefs);if(name==='preview')syncPushPrefs(callPush,prefs).catch(()=>{})});
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='nex-open'&&typeof e.data.target==='string'){if(unlocked)openTarget(e.data.target);else pendingTarget=e.data.target}});
document.addEventListener('change',async e=>{
 if(e.target.name==='remove_photo'&&$('#post-preview'))$('#post-preview').hidden=e.target.checked||!$('#post-preview').src;
 if(e.target.id==='avatar-file'&&e.target.files?.[0]){e.target.form.elements.remove_avatar.checked=false;try{const value=await encodeAvatar(e.target.files[0]);const a=$('.profile-editor .person-avatar');if(a)a.innerHTML='<img alt="" src="'+esc(value)+'">'}catch{error('Не удалось прочитать изображение. Выберите JPG или PNG.')}}
 if(e.target.id==='contact-file'&&e.target.files?.[0]){try{const file=e.target.files[0];if(file.size>2000000)throw Error('size');const raw=(await file.text()).replace(/\r?\n[ \t]/g,'');const nums=[...new Set(raw.split(/\r?\n/).filter(l=>/^(?:[^:;]+\.)?TEL(?:[;:]|$)/i.test(l)).map(l=>normalizePhone(l.slice(l.indexOf(':')+1).replace(/^tel:/i,'')) ).filter(Boolean))].slice(0,30);const field=$('#nex-contacts-search [name=phones]');if(field)field.value=nums.join('\n');if(!nums.length)error('В файле не найдены номера в международном формате.')}catch{error('Не удалось прочитать файл контактов. Максимальный размер 2 МБ.')}}
});
boot();
