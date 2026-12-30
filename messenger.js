import {rich,scatter,authorColor,album,cutSticker,saveFile,themeEditor,themeLink} from './studio.js?v=180';
import {hiddenChat,hiddenSettings,security17} from './privacy.js?v=180';
import {openService,serviceCode} from './workspace.js?v=180';
import {nearby,services,watchTogether} from './apps.js?v=180';
import {locked,lockSettings} from './privacy.js?v=180';
import {shareLocation,refreshGeo,stopSharing} from './location.js?v=180';
import {personalChats} from './personal.js?v=180';
import {historyQuery,pageFrom,threadWindow} from './history.js?v=180';
import {nexFetch,backupMode,switchRoute,prepareConnection} from './network.js?v=180';
import {calls} from './calls.js?v=180';
import {flow,extraPanel,rangeControl,applyFlow,audioBar,roundPlayer,addTranscript,shutdownMedia,endSpeech,renewMotion} from './flow.js?v=180';
import {attachMenu,highlighted,keepLatest,line,lightbox,mobileViewport,popup} from './pulse.js?v=180';
import {locale,t as ui} from './languages.js?v=180';
import {sym,decodePhoto,selectMedia,closePicker,forgetMedia,hint,lens,deviceInfo,recorderOptions} from './capture.js?v=180';
import {packs,poses,stickerLabel,stickerArt,renderSticker,isSticker} from './stickers.js?v=180';
import {badge} from './identity.js?v=180';
import {posts,replacePosts} from './news.js?v=180';
import {notificationPrefs,saveNotificationPrefs,notice,incoming,playTone,activeSubscription,pushSupported,enablePush,disablePush,syncPushPrefs,randomHex,qrImage} from './extras.js?v=180';

const $=s=>document.querySelector(s), root=$('#app'), gate=$('#gate'), dialog=$('#account-dialog');
const URL_BASE='https://gngipfezkloewlwmpqer.supabase.co', KEY='sb_publishable_1PG7y_l63ZoGZD56wIkd7g_63V-E0uJ';
const REDIRECT='https://martinmefik1.github.io/NEX/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let personal=null;
let sb,user=null,profile=null,peer=null,chats=[],channel=null,generation=0,busy=false,refreshing=false,lastRender='',unlocked=false,found=null,mfaFactor=null,enrollment=null,recovering=false;
const columns='id,username,display_name,is_official,bio,status_text,profile_color,avatar_url,city,occupation,website';
const handheld=()=>matchMedia('(max-width:700px)').matches||/iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent);
const safeAvatar=p=>/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p?.avatar_url||'')?p.avatar_url:'';
const shades={violet:'Фиолетовый',blue:'Синий',teal:'Бирюзовый',rose:'Розовый',amber:'Янтарный',slate:'Графит',coral:'Коралловый',lime:'Лаймовый',plum:'Сливовый'};
const hex=v=>/^#[0-9a-f]{6}$/.test(v);
const avatarColor=p=>Object.hasOwn(shades,p?.profile_color)||hex(p?.profile_color)?p.profile_color:'violet';
function colorAttr(p){
 const c=avatarColor(p);
 return 'data-profile-color="'+c+'"'+(hex(c)?' style="--user-color:'+c+'"':'')
}
function setProfileColor(el,c){
 el.dataset.profileColor=c;
 if(hex(c))el.style.setProperty('--user-color',c);else el.style.removeProperty('--user-color')
}
const avatarInner=p=>safeAvatar(p)?'<img alt="" src="'+esc(safeAvatar(p))+'">':esc(initials(p?.display_name));
const avatar=(p,cls='')=>'<span class="person-avatar '+cls+'" '+colorAttr(p)+'>'+avatarInner(p)+'</span>';
const verified=p=>p?.is_official===true?badge('Официальный аккаунт NEX'):'';
const initials=n=>String(n||'?').trim().slice(0,1).toUpperCase();
const profileView=p=>'<div class="profile-hero" '+colorAttr(p)+'>'+avatar(p,'profile-avatar')+'<h3 class="profile-name">'+esc(p.display_name)+verified(p)+'</h3><p>@'+esc(p.username)+'</p>'+(p.status_text?'<span class="profile-status">'+esc(p.status_text)+'</span>':'')+(p.is_official?'<div class="official-caption">Официальный аккаунт NEX</div>':'')+'</div>'+(p.bio?'<div class="profile-detail"><small>О себе</small><p>'+esc(p.bio)+'</p></div>':'');
const clock=t=>new Date(t).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'});
const normalize=v=>String(v||'').trim().replace(/^@/,'').toLowerCase();
const validName=v=>/^[a-z0-9_]{3,24}$/.test(v)&&!['nex','nex_official','admin','support','nex_support'].includes(v);
function errText(e){
 const m=String(e?.message||''),code=e?.code||'';
 if(m.includes('accept rules'))return 'Сначала примите правила группы';
 if(m.includes('muted member'))return 'Администратор временно запретил писать';
 if(m.includes('only admin'))return 'Только администратор может упомянуть всех';
 if(m.includes('delivery unavailable'))return 'Отправка в этот чат недоступна.';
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
function label(t){
 const el=$('#connection-label');
 el.textContent=t;
 el.title=t==='Подключено к NEX'&&backupMode()?'Прямое соединение недоступно. Запросы идут через запасной адрес NEX.':''
}
window.addEventListener('nex:route',()=>label($('#connection-label').textContent));
function setAccess(allowed){
 if(allowed)document.body.classList.remove('warming');
 unlocked=allowed;
 root.hidden=!allowed;root.inert=!allowed;
 gate.hidden=allowed;
 if(!allowed){window.dispatchEvent(new Event('nex:session-reset'));for(const d of document.querySelectorAll('dialog.pulse-dialog[open]:not(.in-call)'))d.close();$('#stories-bar').template='';$('#stories-bar').replaceChildren();$('#stories-bar').onclick=null;$('#account-btn').textContent='Профиль';storySeq++;
   closePicker();clearStory();
   for(const k of ['profileName','profileId','profileAvatar','profileColor','profileOfficial','officialPublisher'])delete root.dataset[k];
   $('#nex-notice').hidden=true;photoCache.clear();replacePosts([]);officialSnapshot='';officialReady=false;officialRevision++;window.dispatchEvent(new CustomEvent('nex:channel-update',{detail:{state:'loading'}}));
   if(dialog.open)dialog.close();
   $('#account-content').textContent='';
   if($('#dialog').open)$('#dialog').close();
   window.dispatchEvent(new Event('nex:close-settings'));
   root.classList.remove('in-chat','dm-mode');
 }
}
const subpages=[],pageRoutes={'Устройства':'devices','Мой профиль':'account','Безопасность':'security','Коды восстановления':'recovery-codes','Уведомления и звуки':'notifications'};
function modal(title,body){
 const prior=dialog.open?dialog.dataset.page:'';
 clearStory();dialog.dataset.page=title;
 document.body.classList.remove('warming');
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
 if(inside&&prior!==title){
  if(!prior)subpages.length=0;
  if(subpages.at(-1)===title)subpages.pop();
  else if(prior&&prior!=='Настройка 2FA'&&prior!=='Сканер NEX'&&pageRoutes[prior])subpages.push(prior)
 }
 const previous=inside?(pageRoutes[subpages.at(-1)]||parents[title]||''):(parents[title]||'');
 const back=(previous||inside)&&!issuedCodes&&!enrollment?'<button type="button" class="icon-btn" '+(previous?'data-nex="'+previous+'"':'data-action="settings"')+' aria-label="Назад"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button>':'';
 dialog.scrollTop=0;$('#account-content').innerHTML='<div class="modal-head">'+back+'<h2>'+esc(title)+'</h2><button class="icon-btn" data-nex="close" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>'+body;
 if(!dialog.open){if(inside)dialog.show();else dialog.showModal()}
 if(prior!==title)renewMotion($('#account-content'));
 if(inside&&dialog.querySelector('.modal-head .icon-btn')===document.activeElement&&matchMedia('(pointer:coarse)').matches)document.activeElement.blur()
}
const field=(label,name,type,extra='')=>'<label class="form-field">'+label+'<input name="'+name+'" type="'+type+'" '+extra+' required></label>';
const submit=t=>'<button class="form-primary" type="submit">'+t+'</button><p class="form-error" id="account-error" role="alert"></p>';
const alt=(action,title)=>'<button type="button" class="form-alt" data-nex="'+action+'">'+title+'</button>';
const idField=(v='')=>'<label class="form-field">Уникальный @ID<div class="username-input"><span>@</span><input name="username" type="text" pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="your_id" value="'+esc(v)+'" required></div></label><p class="auth-note">По этому ID вас найдут в поиске. Используйте от 3 до 24 латинских букв, цифр или знаков подчёркивания.</p>';
const codeField=()=>field('Код подтверждения','code','text','inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000"');
const authEmail='autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@example.com"';
function welcome(){
 document.body.classList.remove('warming');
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
 const pal=$('.welcome-pal,.register-bot');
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
 if(mode==='signup')modal('Создать аккаунт','<div class="register-bot" aria-hidden="true">'+stickerArt(0,0,true)+'</div><p class="gate-copy">Бесплатная регистрация · <button type="button" data-legal="offer">Проект оферты</button></p><form id="nex-signup">'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" placeholder="Как вас зовут"')+idField()+field('Электронная почта','email','email',authEmail)+field('Пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Зарегистрироваться')+'</form>'+alt('login','Уже есть аккаунт? Войти'));
 else if(mode==='reset')modal('Восстановление пароля','<form id="nex-reset">'+field('Электронная почта','email','email',authEmail)+submit('Отправить ссылку')+'</form>'+alt('login','Вернуться ко входу'));
 else modal('Войти в NEX','<p class="gate-copy">Введите почту и пароль своего аккаунта.</p><form id="nex-login">'+field('Электронная почта','email','email',authEmail+' value="'+esc(prefill)+'"')+field('Пароль','password','password','autocomplete="current-password"')+submit('Войти')+'</form>'+alt('signup','Создать аккаунт')+alt('recover','Забыли пароль?')+(handheld()?'':alt('qr','Вход по QR-коду')));
}
const statuses=['На связи','На работе','За рулём','На учёбе','В наушниках','Отвечу позже','Не беспокоить','В отпуске','Без статуса'];
function profileForm(edit=false){
 const color=avatarColor(profile),custom=hex(color)?color:'#ff6b45';
 const input=(key,title,max,type='text')=>'<label class="form-field">'+title+'<input type="'+type+'" maxlength="'+max+'" name="'+key+'" value="'+esc(profile?.[key])+'" '+(type==='url'?'placeholder="https://"':'')+'></label>';
 const phone=edit?'<fieldset class="profile-extra" disabled><legend>Контактный номер</legend><input type="tel" autocomplete="tel" name="contact" maxlength="24" placeholder="+7 999 000 00 00" aria-label="Контактный номер"><label class="switch-row"><strong>Показывать номер</strong><input type="checkbox" name="show_phone"></label><p class="auth-note">Если включить, номер увидят все пользователи NEX в профиле и карточках контакта. Для входа он не используется.</p></fieldset>':'';
 modal(edit?'Редактировать профиль':'Завершите регистрацию',
  '<form id="nex-profile"><div class="profile-editor" '+colorAttr(profile)+'>'+avatar(profile,'profile-avatar')+
  '<button class="photo-pick" type="button" data-photo-for="avatar">'+sym('camera')+' Выбрать фото</button>'+
  '<label class="profile-remove"><input type="checkbox" name="remove_avatar"> Удалить фото</label></div>'+
  '<div class="wall-actions"><button class="photo-pick" type="button" data-photo-for="cover">'+sym('image')+' Обои профиля</button><button type="button" data-clear-cover>Убрать</button></div>'+
  '<div class="color-section"><strong>Цвет профиля</strong><div class="profile-colors">'+Object.entries(shades).map(([v,label])=>'<label class="color-pick" data-profile-color="'+v+'"><input aria-label="'+label+'" type="radio" name="profile_color" value="'+v+'" '+(v===color?'checked':'')+'><span></span></label>').join('')+
  '</div><div class="own-color"><label><input type="color" name="custom_color" value="'+custom+'">Свой цвет</label><input type="text" name="hex_color" aria-label="HEX" maxlength="7" spellcheck="false" value="'+custom+'"></div></div>'+
  field('Имя','display_name','text','maxlength="60" autocomplete="nickname" value="'+esc(profile?.display_name)+'"')+idField(profile?.username||'')+
  input('status_text','Статус',60)+'<div class="status-picks">'+statuses.map(t=>'<button type="button" data-nex="pick-status" data-value="'+esc(t==='Без статуса'?'':t)+'">'+esc(t)+'</button>').join('')+'</div>'+
  '<label class="form-field">О себе<textarea name="bio" maxlength="180" rows="3" placeholder="Расскажите о себе">'+esc(profile?.bio)+'</textarea></label>'+
  input('city','Город',60)+input('occupation','Чем занимаюсь',80)+input('website','Сайт',240,'url')+phone+submit('Сохранить профиль')+'</form>'+(!edit?alt('logout','Выйти из аккаунта'):''));
 const form=$('#nex-profile');
 if(edit)loadCover(profile,form.querySelector('.profile-editor'));
 form.elements.hex_color.onblur=e=>{
  if(!hex(e.target.value.toLowerCase())){e.target.value=form.elements.custom_color.value;hint('Укажите шесть цифр или букв от A до F после #')}
 };
 function pick(c){
  const area=form.querySelector('.own-color');
  area.classList.toggle('selected',hex(c));form.dataset.color=c;
  if(hex(c)){form.elements.profile_color.forEach(el=>el.checked=false);form.elements.custom_color.value=c}
  form.querySelectorAll('.profile-editor,.profile-editor .person-avatar').forEach(el=>setProfileColor(el,c));
 }
 pick(color);
 form.elements.custom_color.oninput=e=>{form.elements.hex_color.value=e.target.value;pick(e.target.value)};
 form.elements.hex_color.oninput=e=>{
  let c=e.target.value.toLowerCase();
  if(/^[0-9a-f]{6}$/.test(c)){c='#'+c;e.target.value=c}
  if(hex(c))pick(c)
 };
 form.onchange=e=>{if(e.target.name==='profile_color'){pick(e.target.value);form.elements.hex_color.value=form.elements.custom_color.value}};
 if(edit)readNumber(profile.id,form)
}
async function readNumber(id,node){
 if(!node)return;
 const r=await sb.from('nex_card_numbers').select('number_text,visible').eq('actor',id).maybeSingle();
 if(!node.isConnected)return;
 if(node.tagName==='FORM'){
  if(r.error){node.querySelector('.profile-extra .auth-note').textContent='Не удалось загрузить номер. Откройте профиль ещё раз.';return}
  node.elements.contact.value=r.data?.number_text||'';
  node.elements.show_phone.checked=!!r.data?.visible;
  node.querySelector('.profile-extra').disabled=false
 }else if(r.data?.visible&&r.data.number_text){
  node.hidden=false;node.querySelector('span').textContent=r.data.number_text
 }
}
function profileDetails(p){
 const items=[['Город',p.city],['Чем занимаюсь',p.occupation]];
 let web='';
 try{const u=new URL(p.website);if(u.protocol==='https:'&&!u.username&&!u.password)web='<a rel="noopener noreferrer nofollow" target="_blank" href="'+esc(u.href)+'">'+esc(u.host+u.pathname)+'</a>'}catch{}
 return '<div class="profile-details">'+items.filter(x=>x[1]).map(([label,v])=>'<div><small>'+label+'</small><span>'+esc(v)+'</span></div>').join('')+(web?'<div><small>Сайт</small>'+web+'</div>':'')+'<div hidden class="card-phone"><small>Контактный номер</small><span dir="ltr"></span></div></div>'
}
async function encodeAvatar(file,room=false){
 if(!file?.size||file.size>52428800||!file.type.startsWith('image/'))throw {code:'bad_photo'};
 const url=window.URL.createObjectURL(file);
 try{const img=new Image();await decodePhoto(img,file,url);
 const canvas=document.createElement('canvas'),size=room?640:224;canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');const side=Math.min(img.naturalWidth,img.naturalHeight);ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,size,size);
 const limit=room?295000:70000;
 for(const quality of (room?[.9,.78,.62,.48,.35]:[.78,.48])){
  const data=canvas.toDataURL('image/jpeg',quality);
  if(data.length<=limit)return data
 }
 throw {code:'bad_photo'};
 }finally{window.URL.revokeObjectURL(url)}
}
let shownProfile=null,profileRun=0,feedRows=[],storyTimer,linkPending=new URLSearchParams(location.search).get('u');
const profileLink=p=>REDIRECT+'?u='+encodeURIComponent(p.username);
async function profileLinkOpen(){
 if(!linkPending||!unlocked||issuedCodes)return;
 const name=normalize(linkPending);linkPending=null;
 const url=new URL(location.href);url.searchParams.delete('u');history.replaceState(history.state,'',url);
 if(!validName(name))return;
 const g=generation,r=await sb.from('nex_profiles').select(columns).eq('username',name).maybeSingle();
 if(g!==generation)return;
 if(r.data)showProfile(r.data);else notice('NEX','Профиль не найден.',null,{quiet:true})
}
window.addEventListener('popstate',()=>{linkPending=new URLSearchParams(location.search).get('u');profileLinkOpen()});
const lineButton=(key,title,icon)=>'<button type="button" class="profile-act" data-social="'+key+'">'+glyph(icon)+'<span>'+title+'</span></button>';
function account(){if(unlocked)showProfile(profile)}
function showProfile(p){
 if(!unlocked||!p)return;
 shownProfile=p;feedRows=[];const own=p.id===user.id,run=++profileRun;
 const actions='<div class="profile-actions">'+(own?lineButton('edit','Изменить','edit'):lineButton('write','Написать','chat'))+lineButton('link','Ссылка','copy')+lineButton('share','Поделиться','forward')+(own?lineButton('qr','QR-код','qr'):'')+'</div>';
 modal(own?'Мой профиль':'Профиль',profileView(p)+actions+profileDetails(p)+(!own?'<button class="setting-row" id="person-controls">'+line('user')+' Контакт и звонки</button>':'')+
 (!own&&peer?.id===p.id?'<button class="setting-row" data-nex="chat-photo">'+sym('image')+' Фото и фон чата</button><h3 class="shared-title">Ваша переписка</h3>'+sharedPanel():'')+
 (own?'<div class="publish-actions"><button data-social="post">＋ Пост</button><button data-social="story">＋ История</button></div>':'')+
 '<div id="feed" aria-live="polite"><div class="shine"></div></div>'+
 (own?'<div class="own-email">Почта видна только вам<strong style="display:block">'+esc(user.email)+'</strong></div><button class="setting-row" data-nex="copy-id">Скопировать @ID</button>':'')+
 '<p class="form-error" id="account-error" role="status"></p>');
 if(!own)$('#person-controls').onclick=()=>controlsFor({k:'dm',t:p.id},p.display_name);
 readNumber(p.id,$('.card-phone'));
 const hero=$('.profile-hero');loadCover(p,hero);if(!own&&peer?.id===p.id)wireShared(thread());
 if(hero&&(own||onlinePeople.has(p.id)))hero.classList.add('present');
 getOnline();
 fetchFeed(p,run)
}
async function fetchFeed(p,run){
 const target=$('#feed'),own=p.id===user.id;
 let limit=18;
 async function render(){
  const {data,error:e}=await sb.from('nex_feed').select('id,author,body,story,created_at,has_photo,clip,story_hours').eq('author',p.id).order('story',{ascending:false}).order('created_at',{ascending:false}).limit(limit+1);
  if(run!==profileRun||!target.isConnected)return;
  if(e){target.innerHTML='<button data-social="return">Не удалось загрузить. Повторить</button>';return}
  feedRows=data.slice(0,limit);
  const stories=feedRows.filter(x=>x.story&&Date.now()-Date.parse(x.created_at)<(x.story_hours||24)*3600000),posts=feedRows.filter(x=>!x.story);
  target.innerHTML=(stories.length?'<h3>Истории</h3><div class="story-row">'+stories.map(x=>'<button class="story-tile'+(storySeen.has(x.id)?' viewed':'')+'" data-story="'+x.id+'" '+colorAttr(p)+'><span>'+(x.clip?sym('video'):'')+esc(x.body||(x.clip?'Видео':'Фото'))+'</span></button>').join('')+'</div>':'')+
   '<h3>Публикации</h3>'+(posts.map(x=>'<article class="feed-post"><div><time>'+new Date(x.created_at).toLocaleString(locale(),{dateStyle:'medium',timeStyle:'short'})+'</time>'+(own?'<button data-drop="'+x.id+'" aria-label="Удалить пост">'+glyph('delete')+'</button>':'')+'</div>'+(x.has_photo?'<img loading="lazy" alt="Фото поста" data-feed="'+x.id+'">':'')+'<p>'+esc(x.body)+'</p></article>').join('')||'<p class="auth-note">Публикаций пока нет</p>')+(data.length>limit?'<button class="form-alt" id="feed-more">Показать ещё</button>':'');
  if($('#feed-more'))$('#feed-more').onclick=()=>{limit+=18;render()};
  for(const x of feedRows.filter(x=>x.has_photo)){
   if(run!==profileRun||!target.isConnected)return;
   const photo=await feedPhoto(x);if(!photo||!target.isConnected)continue;
   if(x.story){const el=target.querySelector('[data-story="'+x.id+'"]');if(el)el.style.backgroundImage='url("'+photo+'")'}
   else target.querySelector('[data-feed="'+x.id+'"]').src=photo
  }
 }
 await render()
}
async function feedPhoto(x){
 if(x.photo)return x.photo;
 const r=await sb.from('nex_feed').select('photo').eq('id',x.id).maybeSingle();
 if(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(r.data?.photo||''))x.photo=r.data.photo;
 return x.photo
}
let storySrc;
function clearStory(){
 storyCancel?.();storyCancel=null;
 clearTimeout(storyTimer);
 if(storySrc){URL.revokeObjectURL(storySrc);storySrc=null}
 const player=$('.story-view video');if(player)player.pause();
 const preview=$('#story-video');if(preview?.src){preview.pause();URL.revokeObjectURL(preview.src)}
}
const storyBucket=()=>sb.storage.from('nex-stories');
let storyCancel;
async function storyView(id){
 const stories=feedRows.filter(x=>x.story&&(Date.now()-Date.parse(x.created_at)<(x.story_hours||24)*3600000||x.archived)).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)),i=stories.findIndex(x=>x.id===id),x=stories[i];
 if(!x||!shownProfile)return;
 markStorySeen(x);
 const owner=shownProfile;
 modal('История','<section class="story-view immersive" '+colorAttr(owner)+'>'+
  '<div class="story-bed"></div><div class="story-bars">'+stories.map((_,j)=>'<i><b style="transform:scaleX('+(j<i?1:0)+')"></b></i>').join('')+'</div>'+
  '<header><button class="story-by" data-social="return">'+avatar(owner)+'<span><strong>'+esc(owner.display_name)+'</strong><small>@'+esc(owner.username)+' · '+esc(clock(x.created_at))+'</small></span></button>'+
  (x.clip?'<button class="story-mute" aria-label="Включить звук">Звук</button>':'')+'<button class="story-pause" aria-label="Пауза">Ⅱ</button></header>'+
  '<button class="story-tap prev" aria-label="Предыдущая история"></button><button class="story-tap next" aria-label="Следующая история"></button>'+
  '<div class="story-description"><p>'+esc(x.body)+'</p>'+(x.author===user.id?'<button data-drop="'+esc(id)+'" aria-label="Удалить историю">'+line('bin')+'</button>':'')+'</div></section>');
 if(x.author===user.id){
  const button=document.createElement('button');button.textContent='Просмотры';button.className='story-audience';$('.story-view header').prepend(button);
  plus('viewers',{id}).then(rows=>{if(Array.isArray(rows)){button.textContent='◉ '+rows.length;button.onclick=()=>{if(!paused)pause.click();showPeople('Зрители',rows)}}}).catch(()=>{})
 }
 const el=$('.story-view'),bar=el.querySelectorAll('.story-bars b')[i],visible=()=>el.isConnected&&dialog.open;
 const close=$('#account-content .modal-head [data-nex=close]');close.classList.add('story-x');el.querySelector('header').append(close);
 const pause=el.querySelector('.story-pause'),mute=el.querySelector('.story-mute'),bed=el.querySelector('.story-bed');
 let player,paused=false,holding=false,loaded=false,time=0,last=0,frame,closed=false,ended=false;
 const move=step=>{
  if(!visible())return;
  const target=stories[i+step];if(target)storyView(target.id);
  else if(step<0)storyView(id);else dialog.close()
 };
 function update(){
  if(!visible()||closed)return;
  const stopped=paused||holding||document.hidden;
  if(player&&loaded){
   if(stopped)player.pause();else if(player.paused)player.play().catch(()=>{if(!visible()||holding||document.hidden||paused)return;paused=true;update()})
  }
  pause.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="currentColor"><path d="'+(paused?'M6 4v16l14-8z':'M6 4h4v16H6zM14 4h4v16h-4z')+'"/></svg>';pause.setAttribute('aria-pressed',String(paused));pause.ariaLabel=paused?'Воспроизвести':'Пауза';last=performance.now();
  cancelAnimationFrame(frame);if(loaded&&!stopped)frame=requestAnimationFrame(tick)
 }
 function tick(now){
  if(!visible()||closed||paused||holding)return;
  time+=Math.min(150,now-last);last=now;
  const portion=player?(player.ended?1:player.currentTime/(Number.isFinite(player.duration)?player.duration:60)):time/8500;
  bar.style.transform='scaleX('+Math.min(1,portion)+')';
  if(portion>=1){
   if(flow.autoStory)return move(1);
   paused=ended=true;update();return
  }
  frame=requestAnimationFrame(tick)
 }
 pause.onclick=()=>{if(ended){if(player)player.currentTime=0;time=0;ended=false}paused=!paused;update()};
 for(const b of el.querySelectorAll('.story-tap')){
  const step=b.classList.contains('prev')?-1:1;
  let down;
  b.onpointerdown=e=>{down={y:e.clientY,x:e.clientX,at:performance.now()};holding=true;b.setPointerCapture(e.pointerId);update()};
  b.onpointerup=e=>{
   if(!down)return;
   const {y,x,at}=down;down=null;holding=false;
   if(e.clientY-y>70)return dialog.close();
   if(Math.abs(e.clientX-x)>55)return move(e.clientX>x?-1:1);
   if(performance.now()-at<320)return move(step);update()
  };
  b.onpointercancel=()=>{down=null;holding=false;update()};
  b.onclick=e=>{if(!e.detail&&e.pointerType!=='touch'&&e.pointerType!=='mouse')move(step)};
  b.oncontextmenu=e=>e.preventDefault()
 }
 const keys=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)};
 dialog.addEventListener('keydown',keys);
 document.addEventListener('visibilitychange',update);
 storyCancel=()=>{closed=true;cancelAnimationFrame(frame);dialog.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',update);player?.pause()};
 const failed=()=>{
  if(closed||!visible())return;
  loaded=false;cancelAnimationFrame(frame);player?.pause();pause.hidden=true;if(mute)mute.hidden=true;
  if(el.querySelector('.story-retry'))return;
  const retry=document.createElement('button');retry.className='story-retry';retry.type='button';
  retry.innerHTML='<strong>Не удалось открыть историю</strong><span>Загрузить ещё раз</span>';
  retry.onclick=()=>{delete x.photo;storyView(id)};
  el.append(retry)
 };
 try{
  if(x.clip){
   const r=await storyBucket().download(x.author+'/'+x.clip);
   if(!visible()||closed)return;
   if(r.error)return failed();
   player=document.createElement('video');player.playsInline=true;player.muted=player.defaultMuted=true;
   player.onloadedmetadata=player.onloadeddata=()=>{loaded=true;update()};player.onerror=failed;player.preload='auto';
   bed.append(player);player.src=storySrc=URL.createObjectURL(r.data);player.load();
   mute.onclick=()=>{player.muted=!player.muted;mute.textContent=player.muted?'Звук':'Без звука';mute.ariaLabel=player.muted?'Включить звук':'Выключить звук';if(!player.muted){paused=false;update()}};
   return
  }
  if(x.has_photo||x.photo){
   const photo=await feedPhoto(x);if(!visible()||closed)return;
   if(!photo)return failed();
   const img=new Image();img.alt='История';img.src=photo;await img.decode();
   if(!visible()||closed)return;
   bed.style.backgroundImage='url("'+photo+'")';bed.append(img)
  }else el.classList.add('text-story');
  loaded=true;update()
 }catch{if(visible()&&!closed)failed()}
}

function composeFeed(story){
 modal(story?'Новая история':'Новый пост','<form id="nex-feed"><p class="auth-note">'+(story?'Видна всем в NEX на выбранный срок.':'Появится в профиле для всех пользователей NEX.')+'</p><input type="hidden" name="story" value="'+Number(story)+'"><label class="form-field">Текст<textarea name="body" rows="4" placeholder="Что нового?" maxlength="'+(story?340:3000)+'"></textarea></label><button type="button" class="pick-cover">'+sym(story?'video':'image')+'<span><b>'+(story?'Фото или видео':'Добавить фото')+'</b><small>'+(story?'Камера и галерея · видео до 60 секунд':'Камера и галерея')+'</small></span><i>＋</i></button><img hidden id="feed-preview" class="full-photo" alt=""><video id="story-video" hidden controls playsinline></video><button type="button" class="form-alt" id="remove-attachment" hidden>Убрать вложение</button>'+submit('Опубликовать')+'</form><button class="form-alt" data-social="return">Отмена</button>');
 const form=$('#nex-feed'),img=$('#feed-preview'),vid=$('#story-video'),remove=$('#remove-attachment');
 const field=form.querySelector('label'),publish=form.querySelector('[type=submit]');
 const setup=chosen=>{
  if(!story)return;
  field.hidden=publish.hidden=!chosen;
  form.querySelector('.pick-cover').hidden=chosen
 };
 if(story){
  form.classList.add('make-story');form.querySelector('.pick-cover').insertAdjacentHTML('beforebegin','<label>Срок истории<select name="hours">'+[6,12,24,48].map(n=>'<option value="'+n+'" '+(n===24?'selected':'')+'>'+n+' ч</option>').join('')+'</select></label>');remove.after(field);field.firstChild.textContent='Описание';
  field.querySelector('textarea').placeholder='Добавьте описание…';setup(false)
 }
 remove.onclick=()=>{setup(false);clearStory();img.hidden=vid.hidden=remove.hidden=true;vid.removeAttribute('src');form.photoData=form.clip=null};
 form.querySelector('.pick-cover').onclick=()=>selectMedia(story?'story':'image',async(file,how)=>{
  if(!form.isConnected)return;
  remove.onclick();error('');
  if(story&&how==='video'){
   form.clip=file;vid.src=URL.createObjectURL(file);vid.hidden=remove.hidden=false;setup(true);return
  }
  const btn=form.querySelector('[type=submit]');btn.disabled=true;
  try{form.photoData=await postImage(file);img.src=form.photoData;img.hidden=remove.hidden=false;setup(true)}
  catch{error('Попробуйте фото JPG или PNG до 50 МБ.')}finally{btn.disabled=false}
 })
 if(story)form.querySelector('.pick-cover').click()
}
async function profileQR(p){
 if(!unlocked||p?.id!==user.id)return;
 modal('QR-код профиля','<div class="qr-profile"><div class="shine"></div></div><button class="form-alt" data-social="return">В профиль</button>');
 const slot=$('.qr-profile');
 try{
  const lib=await import('./vendor/qr.js?v=180');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  await (lib.default||lib).toCanvas(canvas,profileLink(p),{width:1024,margin:5,errorCorrectionLevel:'H',color:{dark:'#142144',light:'#ffffff'}});
  const photo=new Image();photo.src=safeAvatar(p)||'./icons/icon.svg';
  await photo.decode();
  ctx.fillStyle='white';ctx.beginPath();ctx.arc(512,512,100,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(512,512,86,0,Math.PI*2);ctx.clip();ctx.drawImage(photo,426,426,172,172);
  slot.innerHTML='<img alt="QR-код профиля"><h3>@'+esc(p.username)+'</h3><a download="NEX-'+esc(p.username)+'.png" class="form-primary">Скачать PNG</a>';
  const png=canvas.toDataURL();slot.querySelector('img').src=png;slot.querySelector('a').href=png
 }catch{slot.innerHTML='<button data-social="qr">Не удалось создать QR-код. Повторить</button>'}
}
function sharedUsername(body){
 const prefix=REDIRECT+'?u=';
 if(typeof body!=='string'||!body.startsWith(prefix))return '';
 const name=body.slice(prefix.length);
 return validName(name)?name:''
}
function textMessage(body){
 const name=sharedUsername(body);
 if(!name)return renderSticker(body)||rich(body);
 return '<button class="contact-card" data-card="'+esc(name)+'">'+glyph('chat')+'<span><small>Профиль NEX</small><strong>@'+esc(name)+'</strong></span>›</button>'
}
let contactRevision=0;
async function hydrateContacts(){
 const buttons=[...listBox.querySelectorAll('[data-card]')],rev=++contactRevision,g=generation;
 if(!buttons.length)return;
 const ids=[...new Set(buttons.map(b=>b.dataset.card))];
 const people=await sb.from('nex_profiles').select('id,display_name,username,is_official,avatar_url,profile_color').in('username',ids);
 if(g!==generation||rev!==contactRevision)return;
 const found=people.data||[],map=new Map(found.map(p=>[p.username,p]));
 const phones=found.length?await sb.from('nex_card_numbers').select('actor,number_text,visible').in('actor',found.map(p=>p.id)).eq('visible',true):{};
 if(g!==generation||rev!==contactRevision)return;
 const numbers=new Map((phones.data||[]).filter(n=>n.visible).map(n=>[n.actor,n.number_text]));
 for(const el of buttons){
  if(!el.isConnected)continue;
  const p=map.get(el.dataset.card),number=p&&numbers.get(p.id);
  const html=p?avatar(p)+'<span><strong>'+esc(p.display_name)+verified(p)+'</strong><small>@'+esc(p.username)+'</small>'+(number?'<small dir="ltr">'+esc(number)+'</small>':'')+'</span><i>›</i>':glyph('chat')+'<span>@'+esc(el.dataset.card)+'</span>';
  if(el.innerHTML!==html)el.innerHTML=html
 }
}
async function sendCard(p){
 const url=profileLink(p);
 if(navigator.share){try{await navigator.share({title:p.display_name+' в NEX',url});return}catch(e){if(e.name==='AbortError')return}}
 await copyProfile(p)
}
async function copyProfile(p){
 try{await navigator.clipboard.writeText(profileLink(p));const b=$('[data-social=link] span');if(b)b.textContent='Готово';else if($('#share-contact'))$('#share-contact').textContent='Ссылка скопирована'}
 catch{const input=document.createElement('input');input.value=profileLink(p);input.readOnly=true;($('.profile-actions')||$('#share-contact')||$('#account-content')).append(input);input.select()}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||!unlocked)return;
 const p=shownProfile,d=b.dataset;
 if(d.viewUser||d.card){
  if(menuId||issuedCodes||enrollment)return;
  const g=generation,r=await sb.from('nex_profiles').select(columns).eq(d.card?'username':'id',d.card||d.viewUser).maybeSingle();
  if(g!==generation||!b.isConnected)return;
  if(r.data)showProfile(r.data);else notice('NEX','Не удалось открыть этот профиль.',null,{quiet:true});
  return
 }
 if(!p)return;
 if(d.story)return storyView(d.story);
 if(d.drop){clearTimeout(storyTimer);modal('Удалить из профиля?','<form id="nex-feed-delete"><input type="hidden" name="record_id" value="'+esc(d.drop)+'">'+submit('Удалить')+'</form><button class="form-alt" data-social="return">Отмена</button>');return}
 switch(d.social){
  case 'post':composeFeed(false);break;
  case 'story':composeFeed(true);break;
  case 'return':showProfile(p);break;
  case 'link':await copyProfile(p);break;
  case 'share':forward({body:profileLink(p)},p);break;
  case 'external':await sendCard(p);break;
  case 'qr':await profileQR(p);break;
  case 'edit':profileForm(true);break;
  case 'write':dialog.close();window.dispatchEvent(new Event('nex:close-settings'));openPeer(p);break
 }
});
function find(){
 if(!unlocked)return;
 if(dialog.open)dialog.close();
 if($('.new-options')){$('.new-options').dismiss();return}
 const opener=$('.new-chat'),r=opener.getBoundingClientRect(),menu=document.createElement('div');
 menu.className='new-options';menu.style.top=(r.bottom+6)+'px';menu.style.left=Math.max(8,r.right-264)+'px';
 menu.innerHTML='<div class="create-options">'+[['saved','Избранное','<path d="M5 4h14v17l-7-5-7 5z"/>'],['create-group','Новая группа','<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 1 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6"/>'],['create-channel','Новый канал','<path d="M3 10v4h5l11 5V5L8 10H3Zm5 0v4m-3 0 2 6h3l-2-6m14-4v4"/>']].map(([key,title,path])=>'<button type="button" class="setting-row" data-nex="'+key+'"><span class="create-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg></span><strong>'+title+'</strong><span>›</span></button>').join('')+'</div>';
 document.body.append(menu);renewMotion(menu);opener.setAttribute('aria-expanded','true');
 const abort=new AbortController();
 const close=()=>{opener.setAttribute('aria-expanded','false');menu.remove();abort.abort()};
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!opener.contains(e.target))close()},{signal:abort.signal});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();opener.focus()}},{signal:abort.signal});
 window.addEventListener('resize',close,{signal:abort.signal});
 menu.onclick=e=>{if(e.target.closest('button'))close()};
 menu.dismiss=close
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
   out.innerHTML=directory.size?'<h3>Люди</h3>'+[...directory.values()].slice(0,12).map(p=>'<button type="button" class="search-result" data-nex="directory" data-id="'+esc(p.id)+'">'+avatar(p)+'<span><strong>'+highlighted(p.display_name,q)+verified(p)+'</strong><small>@'+highlighted(p.username,q)+'</small></span></button>').join(''):'';
   renderChats();
  }catch{if(g===generation&&seq===searchSeq)out.textContent='Не удалось найти людей. Попробуйте ещё раз.'}
 },180)
}
async function security(){
 if(!unlocked)return;
 modal('Безопасность','<p class="auth-note">Загрузка настроек безопасности…</p>');
 try{
   const r=await sb.auth.mfa.listFactors();if(r.error)throw r.error;
   if(!unlocked||!dialog.open||dialog.dataset.page!=='Безопасность')return;
   const factors=r.data.totp.filter(f=>f.status==='verified');
   modal('Безопасность','<div class="security-status"><span class="security-dot '+(factors.length?'enabled':'')+'"></span><div><strong>Двухфакторная аутентификация</strong><small>'+(factors.length?'Включена — код нужен при входе':'Выключена')+'</small></div></div><p class="auth-note">Используйте Google Authenticator, Microsoft Authenticator или приложение «Пароли» на iPhone. Код меняется каждые 30 секунд.</p>'+factors.map(f=>'<div class="factor-row"><span>'+esc(f.friendly_name||'Authenticator')+'</span><button type="button" class="danger" data-nex="remove-factor" data-id="'+esc(f.id)+'">Удалить</button></div>').join('')+'<button class="form-primary" data-nex="enroll">'+(factors.length?'Добавить резервное приложение':'Подключить 2FA')+'</button><p class="auth-note">Добавьте резервный способ до потери доступа к основному приложению. Не передавайте код настройки другим людям.</p><button class="setting-row" data-nex="recovery-codes">Коды восстановления <span>›</span></button><button class="setting-row" data-nex="change-password">Изменить пароль <span>›</span></button><p class="form-error" id="account-error" role="alert"></p>');
 }catch(e){modal('Безопасность','<p class="form-error">'+esc(errText(e))+'</p>'+alt('security','Повторить'));}
}
async function enroll(){
 if(!unlocked)return;
 const list=await sb.auth.mfa.listFactors();if(list.error)throw list.error;
 // Remove only this user's abandoned, still unverified TOTP setups.
 for(const factor of list.data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){
   const r=await sb.auth.mfa.unenroll({factorId:factor.id});if(r.error)throw r.error;
 }
 const r=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'NEX '+new Date().toLocaleString(locale())});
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
 modal('Изменить пароль','<form id="nex-new-password"><p class="auth-note">Нужен один из трёх кодов, полученных при регистрации. После смены пароля код станет недействительным и понадобится войти заново.</p>'+field('Код восстановления','code','text','autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="48" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"')+field('Новый пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Сохранить пароль')+'</form>'+(!unlocked?alt('logout','Выйти'):''));
}
let previousDM='',previousRooms='';
const preview=m=>String(previewRaw(m)??"").replace(/\|\|[\s\S]+?\|\|/g,"•••");
const previewRaw=m=>!m?'':m.hidden_body?'Скрытое сообщение':!m.media&&sharedUsername(m.body)?'Профиль @'+sharedUsername(m.body):!m.media&&isSticker(m.body)?'Стикер':m.media==='round'?'Видеокружок':m.media==='voice'?'Голосовое сообщение':m.media==='photo'?(m.body==='Фотография'||m.body==='Скрытое сообщение'?m.body:'Фото · '+m.body):m.media==='file'?'Файл · '+m.body:m.body;
const thread=()=>peer?{k:'dm',t:peer.id}:activeRoom?{k:'room',t:activeRoom.id}:null;
const current=c=>!!c&&c.k===thread()?.k&&c.t===thread()?.t;
const watching=c=>current(c)&&!document.querySelector('dialog:modal')&&document.visibilityState==='visible'&&root.classList.contains('dm-mode')&&!dialog.open&&!$('#dialog').open;
let folders=[];
function resetFolders(){
 folders=[];document.querySelectorAll('.custom-folder').forEach(el=>el.remove());
 $('.folder[data-action=all]').classList.add('active');
 for(const el of document.querySelectorAll('.folder:not([data-action=all])'))el.classList.remove('active')
}
async function loadFolders(){
 if(!unlocked)return;
 const g=generation,r=await sb.from('nex_folders').select('id,title,items').order('created_at');
 if(r.error||!unlocked||g!==generation)return;
 folders=r.data||[];
 const active=$('.folder.active')?.dataset.action;
 document.querySelectorAll('.custom-folder').forEach(el=>el.remove());
 for(const folder of folders){
  const btn=document.createElement('button');btn.className='folder custom-folder';btn.textContent=folder.title;btn.dataset.action=folder.id;
  btn.classList.toggle('active',active===folder.id);if(!folder.items.includes('nex'))btn.dataset.noOfficial='1';if(!folder.items.includes('nex-service'))btn.dataset.noService='1';
  btn.onclick=()=>{
   document.querySelectorAll('.folder').forEach(x=>x.classList.toggle('active',x===btn));
   $('#chat-search').value='';$('#chat-search').dispatchEvent(new Event('input'));
   renewMotion($('#real-chats'))
  };$('.folder-row').append(btn)
 }
 if(!$('.folder.active'))$('.folder[data-action=all]').classList.add('active');
 $('#chat-search').dispatchEvent(new Event('input'));
 renderFolderPanel()
}
function renderFolderPanel(){
 const panel=$('#settings-panel');if(panel.hidden||panel.dataset.page!=='Папки с чатами')return;
 panel.querySelector('.my-folders')?.remove();
 const section=document.createElement('div');section.className='my-folders settings-group';section.innerHTML='<h3>Мои папки</h3>';
 for(const item of folders){
  const btn=document.createElement('button');btn.className='setting-row';btn.textContent=item.title;
  const count=document.createElement('small');count.textContent=item.items.length+' ›';btn.append(count);section.append(btn);btn.onclick=()=>editFolder(item)
 }
 const add=document.createElement('button');add.className='form-primary';add.textContent='Создать папку';add.onclick=()=>editFolder();section.append(add);panel.append(section)
}
window.addEventListener('nex:folders',renderFolderPanel);
function editFolder(item,pick){
 const g=generation,items=new Set(item?.items||[]);if(pick)items.add(pick);
 const opts=[['saved:'+user.id,'Избранное',glyph('flag')],['nex-service','NEX · Безопасность','<img class="person-avatar" alt="" src="./icons/icon.svg?v=180">'],['nex','NEX NEWS', '<img class="person-avatar" alt="" src="./icons/news.svg?v=180">'],
 ...chats.filter(x=>!getPrefs({k:'dm',t:x.person.id}).cleared||x.last?.created_at>getPrefs({k:'dm',t:x.person.id}).cleared).map(x=>['dm:'+x.person.id,x.person.display_name,avatar(x.person)]),
 ...rooms.map(r=>['room:'+r.id,r.title,roomAvatar(r)])];
 const d=popup(item?'Изменить папку':'Новая папка','<form class="folder-edit"><input class="pulse-search" name="title" maxlength="28" required placeholder="Название папки" autocomplete="off"><div class="folder-checks">'+opts.map(([key,label,photo])=>'<label class="blur-toggle">'+photo+'<span>'+esc(label)+'</span><input type="checkbox" name="items" value="'+esc(key)+'" '+(items.has(key)?'checked':'')+'></label>').join('')+'</div><p role="alert"></p><button class="form-primary" type="submit">Сохранить</button>'+(item?'<button class="form-alt danger" type="button">Удалить папку</button>':'')+'</form>');
 const form=d.querySelector('form');form.elements.title.value=item?.title||'';
 const save=async remove=>{
  if(!unlocked||g!==generation)return;
  const values={title:form.elements.title.value.trim(),items:new FormData(form).getAll('items')};
  if(!remove&&!values.title){form.elements.title.focus();return}
  form.querySelectorAll('button').forEach(b=>b.disabled=true);
  const tab=sb.from('nex_folders');
  const r=await (remove?tab.delete().eq('id',item.id):item?tab.update(values).eq('id',item.id):tab.insert(values)).select('id').single();
  if(r.error){form.querySelector('p').textContent='Не удалось сохранить папку.';form.querySelectorAll('button').forEach(b=>b.disabled=false);return}
  d.close();await loadFolders()
 };
 form.onsubmit=e=>{e.preventDefault();save(false)};
 if(item)form.querySelector('.danger').onclick=e=>{if(e.target.dataset.ask)save(true);else{e.target.dataset.ask=1;e.target.textContent='Удалить папку и оставить чаты'}}
}
function chooseFolder(c){
 const key=c.k+':'+c.t;
 if(!folders.length)return editFolder(null,key);
 const d=popup('Папки с чатами','<div class="send-options">'+folders.map((f,i)=>'<button data-add="'+i+'">'+esc(f.title)+(f.items.includes(key)?' · убрать':' · добавить')+'</button>').join('')+'<button data-create>＋ Создать папку</button></div>');
 d.querySelector('[data-create]').onclick=()=>{d.close();editFolder(null,key)};
 for(const btn of d.querySelectorAll('[data-add]'))btn.onclick=async()=>{
  const f=folders[btn.dataset.add];if(!f)return;
  const items=f.items.includes(key)?f.items.filter(x=>x!==key):[...f.items,key];btn.disabled=true;
  const r=await sb.from('nex_folders').update({items}).eq('id',f.id);
  if(r.error){btn.disabled=false;hint('Не удалось изменить папку');return}d.close();loadFolders()
 }
}
// Reorder existing rows without reloading all the avatars on every keystroke.
const chatMarkup=new WeakMap();
function patchChats(html){
 if(html===previousDM)return;
 const list=$('#real-chats'),tpl=document.createElement('template');tpl.innerHTML=html;
 const prior=new Map([...list.children].map(node=>[node.dataset.nex+node.dataset.id,node]));
 let at=list.firstElementChild;
 for(const next of [...tpl.content.children]){
  const key=next.dataset.nex+next.dataset.id,old=prior.get(key),markup=next.outerHTML;
  let row=old||next;
  if(old&&chatMarkup.get(old)!==markup){
   old.className=next.className;
   for(const [i,child] of [...next.children].entries()){
    const current=old.children[i];if(!current)old.append(child);else if(!current.isEqualNode(child))current.replaceWith(child)
   }
  }
  if(row!==at)list.insertBefore(row,at);
  at=row.nextElementSibling;chatMarkup.set(row,markup);prior.delete(key)
 }
 for(const el of prior.values())el.remove();
 previousDM=html
}
function chatAvatar(c,original){
 const image=personal?.photo(c);
 return image?'<span class="person-avatar">'+image+'</span>':original
}
function repaintPersonal(){
 if(!personal||!unlocked)return;
 if(peer||activeRoom){
  if(activeRoom&&dialog.open&&$('.room-hero'))refreshRoomPicture(activeRoom);
  const el=$('#peer-avatar'),html=personal.photo(thread())||(peer?avatarInner(peer):roomPic(activeRoom));
  if(el.innerHTML!==html)el.innerHTML=html
 }
 renderChats()
}
function renderChats(){
 const q=$('#chat-search').value.trim().toLowerCase(),folder=document.querySelector('.folder.active')?.dataset.action||'all';
 $('#stories-bar').hidden=!!q||folder!=='all';
 const custom=folders.find(f=>f.id===folder);
 const rows=!['all','unread'].includes(folder)&&!custom?[]:chats.map(({person:p,last:m})=>({id:p.id,title:p.display_name,by:p.username,photo:'<span class="presence-wrap '+(onlinePeople.has(p.id)?'present':'')+'">'+chatAvatar({k:'dm',t:p.id},avatar(p))+'</span>',badge:verified(p),m,time:m.created_at,action:'peer'}));
 for(const r of rooms){
  if(!custom&&!['all','unread'].includes(folder)&&folder!==r.kind+'s')continue;
  const m=roomLast.get(r.id);
  rows.push({id:r.id,title:r.title,by:'',photo:chatAvatar({k:'room',t:r.id},roomAvatar(r)),badge:'<small class="nx-kind">'+roomLabel(r).toLowerCase()+'</small>',m,time:m?.created_at||r.created_at,action:'room',fallback:memberCount(r)});
 }
 if((custom||['all','unread'].includes(folder))&&personal)rows.push(personal.savedRow());
 const visible=rows.filter(x=>!hiddenChat(user?.id,x.id)).filter(x=>folder!=='unread'||Number(x.m?.unread)>0||rowPrefs(x).flagged).filter(x=>!custom||custom.items.includes(prefKey(rowThread(x).k,x.id))).filter(x=>!rowPrefs(x).cleared||x.time>rowPrefs(x).cleared).filter(x=>(x.title+' @'+x.by+' '+preview(x.m)).toLowerCase().includes(q)).sort((a,b)=>Number(!!rowPrefs(b).pinned)-Number(!!rowPrefs(a).pinned)||Number(!!rowPrefs(b).priority)-Number(!!rowPrefs(a).priority)||b.time.localeCompare(a.time));
 const html=visible.map(x=>{
  const selected=x.action==='saved'?root.classList.contains('saved-mode'):thread()?.t===x.id, prefs=rowPrefs(x),n=Number(x.m?.unread||0);
  const summary=x.m?(x.m.sender_id===user?.id?'Вы: ':'')+preview(x.m):x.fallback;
  return '<button class="chat-row real-chat '+(selected?'selected':'')+'" data-nex="'+x.action+'" data-id="'+esc(x.id)+'">'+x.photo+'<span class="chat-copy"><span class="chat-top"><span class="channel-name">'+highlighted(x.title,q)+x.badge+(prefs.muted?glyph('mute'):'')+'</span><time>'+(x.time?esc(clock(x.time)):'')+'</time></span><span class="chat-bottom"><span>'+highlighted(summary,q)+'</span>'+(n?'<b class="unread" aria-label="Непрочитанных: '+n+'">'+n+'</b>':prefs.flagged?'<b class="unread dot"></b>':prefs.pinned?glyph('pin'):'')+'</span></span></button>'
 }).join('');
 patchChats(html);updateLatest()
 const official=Number(!$('#channel-row').hidden)+Number(!$('#service-row').hidden);
 $('.count').textContent=String(visible.length+official);$('#empty-search').hidden=official>0||visible.length>0||directory.size>0
}

function listConversations(full){
 return sb.from(full?'nex_conversations':'nex_dm_inbox').select('*').order('created_at',{ascending:false})
}
let profileStamp=0;
async function refresh(){
 if(!profile||!user)return;
 if(refreshing){dmPending=true;return}
 refreshing=true;
 const g=generation,u=user.id;
 try{
  // Keep the profile photos in memory only for this account.
  const full=!profileStamp||Date.now()-profileStamp>60000;
  let result=await listConversations(full);
  if(g!==generation)return;
  if(full&&['42P01','PGRST205'].includes(result.error?.code))result=await listConversations(false);
  if(result.error)throw result.error;
  if(g!==generation)return;
  const byId=new Map(chats.map(x=>[x.person.id,x.person])),map=new Map();
  for(const {person,...m} of result.data){
   const id=m.sender_id===u?m.recipient_id:m.sender_id;
   if(!map.has(id))map.set(id,m);
   if(person?.id===id)byId.set(id,person)
  }
  const ids=[...map.keys()],missing=ids.filter(id=>!byId.has(id));
  while(missing.length){
   const r=await sb.from('nex_profiles').select(columns).in('id',missing.splice(0,80));
   if(g!==generation)return;
   if(r.error)throw r.error;
   for(const p of r.data)byId.set(p.id,p)
  }
  if(full)profileStamp=Date.now();
if(peer&&byId.has(peer.id)){
 const next=byId.get(peer.id);
 if(peer!==next&&JSON.stringify(next)!==JSON.stringify(peer)){
 peer=next;$('#peer-avatar').innerHTML=personal?.photo(thread())||avatarInner(peer);setProfileColor($('#peer-avatar'),avatarColor(peer));$('#peer-name').innerHTML=esc(peer.display_name)+verified(peer);$('#peer-username').textContent=peer.is_official?'Официальный аккаунт NEX':peer.status_text||'@'+peer.username}
}
const contactsChanged=chats.map(x=>x.person.id).join()!==ids.join();
chats=ids.filter(id=>byId.has(id)).map(id=>({person:byId.get(id),last:map.get(id)}));if(contactsChanged)getOnline();renderChats();if(peer&&root.classList.contains('dm-mode'))await messages();label('Подключено к NEX')}catch(e){if(g===generation)label('Нет связи с сервером')}finally{refreshing=false;if(dmPending){dmPending=false;refresh()}}}

let threadRevision=0,dmPending=false,roomsPending=false;
const tail=keepLatest($('#private-scroll'),$('#private-messages'));
mobileViewport(tail);
const revealed=new Set();
const storedOpens=new Set();
function rememberOpen(id){
 if(!id||revealed.has(id))return;
 revealed.add(id);
 if(!user)return;
 sb.from('nex_opened').insert({message:id}).then(r=>{if(r.error&&r.error.code!=='23505')hint('Нет связи. Отметка о просмотре сохранена до выхода из аккаунта.')}).catch(()=>{})
}
async function loadOpens(rows){
 const ids=rows.filter(m=>m.hidden_body&&!revealed.has(m.id)&&!storedOpens.has(m.id)).map(m=>m.id),g=generation;
 while(ids.length){
  const batch=ids.splice(0,70),r=await sb.from('nex_opened').select('message').in('message',batch);
  if(g!==generation||r.error)return;
  for(const item of r.data||[])revealed.add(item.message);
  for(const id of batch)storedOpens.add(id)
 }
}
function photoCaption(m){return m.media==='photo'&&(m.hidden_body||m.body)!=='Фотография'?(m.hidden_body||m.body):''}
function content(m){
 if(m.single_view)return m.sender_id===user.id?'① Одноразовое фото':'<button class="nx-once" data-once>① Открыть один раз</button>';
 const text=m.hidden_body||m.body;
 const caption=photoCaption(m)&&m.body!=='Стикер'?'<div class="photo-caption">'+rich(photoCaption(m))+'</div>':'';
 if(m.live_geo)return '<a rel="noopener noreferrer" target="_blank" class="nx-location" data-live-geo="'+esc(m.id)+'">Геопозиция · 15 минут</a>';
 const html=m.media?mediaView(m)+caption:textMessage(text);
 if(!m.hidden_body||revealed.has(m.id))return html;
 return '<div class="secret '+(revealed.has(m.id)?'opened':'')+'"><div class="secret-content" '+(revealed.has(m.id)?'':'inert')+'>'+html+'</div><button class="lift-blur" aria-label="Показать сообщение" data-reveal="'+m.id+'">'+line('eye')+'<span>Открыть</span></button></div>'
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-reveal]');if(!button||menuId)return;
 const box=button.closest('.secret');rememberOpen(button.dataset.reveal);box.classList.add('opened');box.firstElementChild.inert=false
});
// Update receipts in place. Live reactions, video elements and captions keep their own DOM.
const originalRows=new WeakMap();
function mergeThread(html){
 if(html===lastRender)return;
 const list=$('#private-messages');
 const template=document.createElement('template');template.innerHTML=html;
 const incoming=new Set([...template.content.children].map(n=>n.dataset.message));
 for(const el of [...list.children])if(!el.dataset.message||!incoming.has(el.dataset.message))el.remove();
 const old=new Map([...list.children].map(n=>[n.dataset.message,n]));
 let current=list.firstElementChild;
 for(const node of [...template.content.children]){
  const id=node.dataset.message,match=id&&old.get(id),nextTime=node.querySelector('time');
  const signature=node.innerHTML.split('<div class="reactions"></div><time>')[0];
  let keep=node;
  if(match&&originalRows.get(match)===signature){
   const t=match.querySelector('time');
   if(t&&nextTime&&!t.isEqualNode(nextTime))t.replaceWith(nextTime);
   keep=match
  }else if(match){
   const oldMedia=match.querySelector('.media-slot'),newMedia=node.querySelector('.media-slot');
   if(oldMedia&&newMedia&&oldMedia.dataset.media===newMedia.dataset.media&&oldMedia.dataset.revision===newMedia.dataset.revision)newMedia.replaceWith(oldMedia);
   if(match===current)current=node;
   match.replaceWith(node)
  }
  originalRows.set(keep,signature);
  if(current!==keep)list.insertBefore(keep,current);
  current=keep.nextElementSibling;
 }
 while(current){const next=current.nextElementSibling;current.remove();current=next}

 lastRender=html;
}
function forgetMessage(id,room){
 if(!id)return;
 const el=[...$('#private-messages').children].find(n=>n.dataset.message===String(id));
 if(el){
  threadRevision++;setPaging(null);threadRows.delete(id);
  scatter(el);el.remove();lastRender='deleted';room?roomMessages():messages()
 }
 if(room)refreshRooms();else refresh();
}
const actions={round:'записывает кружок',type:'печатает',sticker:'выбирает стикер',file:'отправляет файл',photo:'отправляет фото',voice:'записывает голосовое'};
let visit=null,activity=null,typingTimer,activityTimer,typingSent=0,device,localAction=null;
function statusLine(){
 if(!thread())return;
 const line=$('#peer-username');
 line.classList.toggle('live',!!activity||!!peer&&!!visit?.online);
 $('#peer-avatar').classList.toggle('present',!!peer&&!!visit?.online);
 if(activity){line.textContent=ui(activity)+'…';return}
 if(activeRoom){line.textContent=memberCount(activeRoom);return}
 if(visit?.online){line.textContent=ui('в сети');return}
 if(!visit?.visited){line.textContent=peer.status_text||'@'+peer.username;return}
 const date=new Date(visit.visited),n=Math.max(0,Math.floor((Date.now()-date)/60000));
 line.textContent=ui('был(а)')+' '+(!n?ui('только что'):n<1440?new Intl.RelativeTimeFormat(locale(),{numeric:'always'}).format(n<60?-n:-Math.floor(n/60),n<60?'minute':'hour'):date.toLocaleString(locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))
}
window.addEventListener('nex:language',statusLine);
async function checkVisit(){
 const c=thread();if(!peer||!unlocked)return;
 const seq=++visitSeq;
 const r=await sb.rpc('nex_visit',{who:c.t});
 if(seq===visitSeq&&current(c)&&!r.error){visit=r.data?.[0];statusLine()}
}
async function pulse(visible=document.visibilityState==='visible'){
 if(!unlocked)return;
 const g=generation;
 // Push subscription lookup must not delay the first heartbeat or pagehide.
 const ep=pushEndpoint;
 if(visible)activeSubscription().then(s=>{if(g===generation){
  pushEndpoint=s?.endpoint||null;
  if(!ep&&pushEndpoint&&!document.hidden)pulse()
 }}).catch(()=>{});
 if(g!==generation||!unlocked)return;
 device ||=crypto.randomUUID();
 await sb.rpc('nex_pulse',{dev:device,visible:visible&&!document.hidden,ep,k:null,t:null,a:null})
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
document.addEventListener('visibilitychange',()=>{pulse();if(document.hidden)signal(null);else{getOnline();checkVisit();markVisible()}});
const viewBox=$('#private-scroll'),older=$('#older-messages'),newer=$('#newer-messages'),latest=$('#latest-message');
let windowState={before:false,after:false},paging=null,refreshPending=false,scrollFrame=0;
function updateLatest(){
 const c=thread();
 latest.hidden=!c||(!windowState.after&&viewBox.scrollHeight-viewBox.scrollTop-viewBox.clientHeight<Math.min(180,viewBox.clientHeight*.35));
 if(latest.hidden)return;
 const recent=c.k==='dm'?chats.find(x=>x.person.id===c.t)?.last:roomLast.get(c.t);
 const count=Number(recent?.unread||0),badge=latest.querySelector('span');
 badge.hidden=!count;badge.textContent=count>99?'99+':String(count);
 latest.ariaLabel='К последнему сообщению'+(count?' · Непрочитанных '+count:'')
}
function setPaging(step){
 paging=step;viewBox.toggleAttribute('data-loading',!!step);
 older.disabled=newer.disabled=!!step;
 older.textContent=step==='before'?'Загружаем…':'Предыдущие сообщения';
 newer.textContent=step==='after'?'Загружаем…':'Следующие сообщения'
}
function movePage(step){
 if(!threadRows.size||!windowState[step]||paging)return;
 tail.pause();loadThread(step)
}
function toLatest(){
 if(windowState.after||paging)return loadThread('latest');
 tail.end();updateLatest();markVisible()
}
latest.onclick=toLatest;
older.onclick=()=>movePage('before');newer.onclick=()=>movePage('after');
viewBox.addEventListener('scroll',()=>{
 if(scrollFrame)return;
 scrollFrame=requestAnimationFrame(()=>{
  scrollFrame=0;updateLatest();
  if(paging||!thread()||!viewBox.clientHeight||tail.following())return;
  if(windowState.before&&viewBox.scrollTop<115)movePage('before');
  else if(windowState.after&&viewBox.scrollHeight-viewBox.clientHeight-viewBox.scrollTop<115)movePage('after')
 })
},{passive:true});
async function jumpMessage(id,query=''){
 const c=thread(),g=generation;if(!c||!id)return;
 if(!threadRows.has(id)&&!await loadThread('around',id))return;
 if(!current(c)||g!==generation)return;
 const row=[...listBox.children].find(r=>r.dataset.message===id);
 if(!row){hint('Сообщение недоступно');return}
 for(const old of listBox.querySelectorAll('mark'))old.replaceWith(document.createTextNode(old.textContent));
 row.normalize();if(query)markText(row,query);
 tail.pause();
 const rect=row.getBoundingClientRect();
 viewBox.scrollTop+=rect.top-viewBox.getBoundingClientRect().top-Math.max(8,(viewBox.clientHeight-rect.height)/2);
 tail.capture();updateLatest();
 if(flow.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)row.animate([{opacity:.32},{opacity:1}],{duration:420})
}
const drafts=new Map();
function restoreDraft(){
 const c=thread();
 $('#message-body').value=flow.keepDrafts&&c?drafts.get(prefKey(c.k,c.t))||'':''
}
function leaveThread(){readObserver?.disconnect();$('#nx-welcome')?.remove();$('#nx-tags')?.remove();$('#nx-call-cards')?.remove();
 personal?.close();root.classList.remove('saved-mode');
 const old=thread();
 if(unlocked&&old){
  const key=prefKey(old.k,old.t),body=editing?.draft??$('#message-body').value;
  if(flow.keepDrafts&&body.trim())drafts.set(key,body);else drafts.delete(key)
 }
 windowState={before:false,after:false};setPaging(null);refreshPending=false;
 cancelAnimationFrame(scrollFrame);scrollFrame=0;
 older.hidden=newer.hidden=latest.hidden=true;viewBox.removeAttribute('data-newer');
 queueSeq++;
 document.querySelectorAll('.pulse-dialog:not(.in-call)').forEach(d=>d.close());
 shutdownMedia();$('#start-call').hidden=true;if($('#outbox-list'))$('#outbox-list').closest('dialog').close();$('#pending-send').hidden=true;$('#pending-send').onclick=null;$('#pending-send').replaceChildren();
 if(picking){closePicker();picking=null}
 pin=null;pinsInChat=[];$('#pin-strip').hidden=true;reactions=[];setReply(null);mediaObserver?.disconnect();cancelAnimationFrame(mediaFrame);
 signal(null);clearTimeout(activityTimer);activity=visit=null;cancelVoice();dropFiles();hideMenu();
 $('#pinned-bar').hidden=true;threadRows.clear();readKey='';threadRevision++;
}
let threadRows=new Map(),readKey='',pin=null,pinsInChat=[];
function markVisible(){
 const c=thread(),box=$('#private-scroll');
 if(windowState.after||paging||!watching(c)||box.scrollHeight-box.scrollTop-box.clientHeight>85)return;
 const last=[...threadRows.values()].at(-1);if(!last||last.id===readKey)return;
 readKey=last.id;clearNotices(c.k+':'+c.t);
 sb.rpc('nex_read',{...c,mid:last.id}).then(r=>{
  if(!current(c))return;
  if(r.error){if(readKey===last.id)readKey='';return}
  const m=peer?chats.find(x=>x.person.id===c.t)?.last:roomLast.get(c.t);
  if(m&&m.created_at<=last.created_at){m.unread=0;renderChats()}
 })
}
$('#private-scroll').addEventListener('scroll',markVisible,{passive:true});
document.addEventListener('close',markVisible,true);
window.addEventListener('nex:call-ended',markVisible);
const msgTable=c=>c.k==='room'?'nex_room_messages':'nex_messages';
async function loadThread(step='refresh',target){
 const c=thread();if(!c||!unlocked)return;
 if(paging&&step==='refresh'){refreshPending=true;return}
 const seq=++threadRevision,g=generation,cleared=getPrefs(c).cleared;
 const valid=()=>g===generation&&current(c)&&seq===threadRevision&&cleared===getPrefs(c).cleared;
 const account=user.id,rows=(edge,asc,inclusive)=>historyQuery(sb,account,c,cleared,edge,asc,inclusive);
 if(step!=='refresh')setPaging(step);
 try{
 const progress=sb.from('nex_reads').select('seen').eq('kind',c.k).eq('target',peer?user.id:c.t);
 const [page,reads,pins]=await Promise.all([
  threadWindow(rows,windowState,step,target,[...threadRows.values()],tail.following()),
  (peer?progress.eq('reader',c.t):progress.neq('reader',user.id)).order('seen',{ascending:false}).limit(1),
  rows().not('pinned_at','is',null).order('pinned_at',{ascending:false}).limit(100)
 ]);
 if(!valid())return;
 if(!page){hint('Сообщение удалено или недоступно');return}

 await loadOpens(page.rows);if(!valid())return;
 const people=new Map(),ids=[...new Set(page.rows.map(m=>m.sender_id))];
 if(activeRoom&&ids.length){const p=await sb.from('nex_profiles').select('id,display_name,is_official').in('id',ids);for(const x of p.data||[])people.set(x.id,x)}
 if(!valid())return;
 const initial=!lastRender,follow=step==='latest'||step==='refresh'&&(initial||tail.following())&&!page.after;
 if(!follow)tail.pause();
 windowState={before:page.before,after:page.after};
 older.hidden=!page.before;newer.hidden=!page.after;
 viewBox.toggleAttribute('data-newer',page.after);
 pinsInChat=(pins.data||[]).filter(m=>m.pinned_at);
 pin=pinsInChat[0];paintPin();
 const seen=reads.data?.[0]?.seen;
 threadRows=new Map(page.rows.map(m=>[m.id,m]));
 const html=[...threadRows.values()].map(m=>{
  const own=m.sender_id===user.id,p=people.get(m.sender_id),read=seen&&seen>=m.created_at;
  const mark=own?'<svg class="receipt" aria-label="'+(read?'Прочитано':'Отправлено')+'" viewBox="0 0 24 16" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 8 4 4 10-10'+(read?'M10 10l2 2L22 2':'')+'"/></svg>':'';
  return '<div data-message="'+esc(m.id)+'" class="private-msg '+(own?'out':'')+'"><div tabindex="0" class="private-bubble '+(m.media==='photo'&&m.body==='Стикер'?'sticker-bubble nx-photo-sticker':!m.media&&isSticker(m.body)?'sticker-bubble':'')+'">'+(!own&&activeRoom?.kind==='group'?'<button type="button" class="bubble-sender" style="color:'+authorColor(m.sender_id)+'" data-view-user="'+esc(m.sender_id)+'">'+esc(p?.display_name||'Участник')+verified(p)+'</button>':'')+quote(m)+content(m)+'<div class="reactions"></div><time>'+(m.pinned_at?'📌 ':'')+(m.edited_at?'изменено · ':'')+esc(clock(m.created_at))+mark+'</time></div></div>'
 }).join('')||'<div class="empty-search">'+(activeRoom?.kind==='channel'?'Публикаций пока нет':'Начните разговор')+'</div>';
 mergeThread(html);observeRead(c);paintSending();refreshGeo(sb);mountFiles();paintMarks();fetchMarks();hydrateContacts();
 if(follow){if(initial)tail.open();else tail.end()}else tail.restore();
 updateLatest();return true
 }catch(err){
  if(valid()){
   hint(errText(err));
   if(!lastRender){
    const retry=document.createElement('button');retry.type='button';retry.className='history-page';
    retry.textContent='Не удалось загрузить чат. Повторить';retry.onclick=()=>loadThread('latest');
    listBox.replaceChildren(retry)
   }
  }
 }finally{
  if(current(c)&&seq===threadRevision){
   if(paging)setPaging(null);
   if(step!=='around')markVisible();
   if(refreshPending){refreshPending=false;loadThread()}
  }
 }
}
function messages(){if(peer)return loadThread()} function roomMessages(){if(activeRoom)return loadThread()}

const mediaKey=(m,c)=>m.sender_id+'/'+c.k+'/'+(m.attachment||m.id);
const storage=()=>sb.storage.from('nex-chat');
let files=new Map(),recording=null,uploading=false,requestingMic=false;
function dropFiles(){
 for(const v of files.values())if(v.url)URL.revokeObjectURL(v.url);
 files.clear();
}
const videoFile=m=>m.media==='file'&&/\.(mp4|mov|webm|m4v)$/i.test(m.hidden_body||m.body);
function mediaView(m){
 return '<div class="media-slot" data-revision="'+esc(m.attachment)+'" data-media="'+m.id+'"><button type="button" class="file-card" data-file="'+m.id+'">'+(m.media==='file'?'↓ '+esc(m.body):'Загрузка…')+'</button></div>'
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
 if(slot.hasAttribute('aria-busy')||slot.querySelector('img,audio,video'))return;
 slot.setAttribute('aria-busy','true');
 const c=thread();
 try{
  const video=videoFile(m)||m.media==='round';
  let url,streamed=false;
  if(video&&!files.has(mediaKey(m,c))&&!m.hidden_body&&!m.expires_at&&!slot.dataset.fallback&&sb.storage&&storage()?.createSignedUrl){
   try{
    const signed=await storage().createSignedUrl(mediaKey(m,c),600);
    if(signed.data?.signedUrl){url=signed.data.signedUrl;streamed=true}
   }catch{}
  }
  url||=await fetchFile(m,c);if(!current(c)||!slot.isConnected)return;
  const el=document.createElement(m.media==='voice'?'audio':video?'video':'img');
  if(m.media==='voice')el.preload='metadata';
  else if(video){el.playsInline=true;el.muted=m.media==='round';el.controls=videoFile(m);el.preload='metadata';if(el.controls)el.className='chat-clip'}
  else{el.alt='Фотография';el.dataset.photoOpen=m.id}
  el.src=url;
  el.onerror=()=>{
   if(!slot.isConnected)return;
   if(streamed&&current(c)){slot.dataset.fallback='1';slot.replaceChildren();slot.removeAttribute('aria-busy');fillSlot(slot,m);return}
   slot.innerHTML='<button data-file="'+m.id+'" class="file-card">↓ Скачать</button>'};
  if(m.media==='voice')voicePlayer(slot,el,m);
  else if(m.media==='round')roundPlayer(slot,el);
  else slot.replaceChildren(el);
  if(video||m.media==='voice'){
   const author=m.sender_id===user.id?'Вы':slot.closest('.private-bubble')?.querySelector('.bubble-sender')?.textContent||peer?.display_name||activeRoom?.title||'NEX';
   audioBar(el,author,!video?'Голосовое сообщение':m.media==='round'?'Видеосообщение':'Видео');
   if(!videoFile(m))addTranscript(slot,el,m)
  }
  tail.settle();
 }catch{if(slot.isConnected)slot.innerHTML='<button data-retry="'+m.id+'" class="file-card">Повторить загрузку</button>'}
 finally{slot.removeAttribute('aria-busy')}
}
let mediaObserver,mediaFrame;
function mountFiles(){
 mediaObserver ||=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const el=entry.target,m=threadRows.get(el.dataset.media);mediaObserver.unobserve(el);
   if(m&&el.isConnected)fillSlot(el,m);
  }
 },{root:$('#private-scroll'),rootMargin:'250px'});
 mediaObserver.disconnect();
 const waiting=[];
 for(const el of listBox.querySelectorAll('.media-slot')){
  const m=threadRows.get(el.dataset.media);
  if(m&&(m.media!=='file'||videoFile(m))&&!el.hasAttribute('aria-busy')&&!el.querySelector('img,audio,video,[data-retry]')){
   mediaObserver.observe(el);waiting.push(el)
  }
 }
 // After a large jump WebKit may still be observing the previous viewport.
 // Check only pending cells, once, after positioning the new page.
 cancelAnimationFrame(mediaFrame);
 if(waiting.length)mediaFrame=requestAnimationFrame(()=>{
  const area=viewBox.getBoundingClientRect();
  if(!area.height)return;
  for(const el of waiting){
   if(!el.isConnected||el.querySelector('img,audio,video,[data-retry]'))continue;
   const r=el.getBoundingClientRect(),m=threadRows.get(el.dataset.media);
   if(m&&r.height&&r.bottom>=area.top&&r.top<=area.bottom){
    mediaObserver.unobserve(el);fillSlot(el,m)
   }
  }
 })
}
async function downloadFile(m){
 const c=thread();
 try{
  const url=await fetchFile(m,c);if(!current(c))return;
  const a=document.createElement('a');a.href=url;a.download=m.media==='file'?m.body.replace(/[\\/\x00-\x1f]/g,'_'):m.media==='voice'?'NEX-voice':m.media==='round'?'NEX-video':'NEX-photo';
  document.body.append(a);a.click();a.remove()
 }catch{$('#message-status').textContent='Не удалось скачать вложение.'}
}
async function upload(file,media,c,opt={}){
 if(!file||!current(c)||uploading||!unlocked)return;
 const status=$('#message-status'),g=generation;
 if(!file.size||file.size>52428800){status.textContent='Выберите непустой файл до 50 МБ.';return}
 const msg={id:crypto.randomUUID(),media,reply_id:replyTo?.id||null,body:opt.caption|| (media==='round'?'Видеокружок':media==='voice'?'Голосовое сообщение':media==='photo'?'Фотография':file.name.trim().slice(0,240)||'Файл'),[c.k==='room'?'room_id':'recipient_id']:c.t};
 const path=mediaKey({...msg,sender_id:user.id},c),bucket=storage();
 uploading=true;status.textContent='Отправляем…';signal(media==='voice'?'file':media);
 try{
  const r=await bucket.upload(path,file,{contentType:media==='file'&&!/^video\/(mp4|webm|quicktime)$/.test(file.type)?'application/octet-stream':file.type.split(';')[0],upsert:false});
  if(r.error)throw r.error;
  if(g!==generation)return;
  const result=await transmit(c,msg,opt);
  if(result.error){if(result.error.code)await bucket.remove([path]);throw result.error}
  if(current(c)){
   if(!opt.due&&media!=='file'&&!files.has(path)){
    const url=URL.createObjectURL(file);files.set(path,{url,task:Promise.resolve(url)})
   }
   setReply(null);status.textContent='';if(!opt.due)loadThread('latest')
  }
  c.k==='room'?refreshRooms():refresh()
 }catch{if(current(c))status.textContent='Не удалось отправить вложение. Попробуйте ещё раз.'}
 finally{uploading=false;if(current(c))signal(null)}
}
let picking=null;
$('#attach-btn').addEventListener('click',()=>{
 if(recording||uploading||!thread())return;
 closeStickers();picking=thread();
 selectMedia('chat',(file,how,opt)=>{
  const c=picking;picking=null;
  if(!c||!current(c))return;
  if(opt?.once){sendOnce(file,c);return}
  if(opt?.round)return upload(file,'round',c);
  if(opt?.sticker){stickerPreview(file,c);return}
  if(how==='location')return shareLocation(sb,c,peer?.display_name||activeRoom?.title,()=>{if(current(c))loadThread('latest')},()=>current(c)&&unlocked);
  if(how==='image'&&!/^image\/(jpeg|png|gif|webp|avif)$/i.test(file.type)){
   postImage(file).then(src=>fetch(src)).then(res=>res.blob()).then(blob=>upload(blob,'photo',c,opt)).catch(()=>hint('Не удалось открыть фото. Выберите JPG или PNG.'));return
  }
  upload(file,how==='image'?'photo':'file',c,opt)
 })
});
const cameraStage=$('#record-stage'),voiceBar=$('#voice-bar'),view=$('#camera-preview');
$('#flip-camera').innerHTML=sym('flip');
function closeStage(){
 cameraStage.hidden=true;view.hidden=true;view.srcObject=null;
 $('#message-form').before(voiceBar)
}
window.addEventListener('pagehide',()=>cancelVoice());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording?.video)cancelVoice()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&recording)cancelVoice()});
let roundMode=false,gesture=null;
const mic=$('#mic-btn'),formatSeconds=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
try{if(localStorage.getItem('nex.storage.choice.1')==='prefs')roundMode=localStorage.getItem('nex.mode')==='round'}catch{}
function modeIcon(){
 try{if(localStorage.getItem('nex.storage.choice.1')==='prefs')localStorage.setItem('nex.mode',roundMode?'round':'voice')}catch{}
 mic.innerHTML=glyph(roundMode?'camera':'mic');mic.ariaLabel=roundMode?'Удерживайте для записи кружка':'Удерживайте для записи голосового'
}
function cancelVoice(send=false){
 if(gesture){clearTimeout(gesture.timer);gesture=null}
 const r=recording;if(!r){if(requestingMic)closeStage();return}
 recording=null;r.send=send;clearInterval(r.timer);
 if(r.rec.state!=='inactive')r.rec.stop();
 r.stream.getTracks().forEach(t=>t.stop());
 r.cam?.close();closeStage();
 $('#voice-bar').hidden=true;$('#message-form').hidden=false;signal(null)
}
const pauseRec=document.createElement('button');
pauseRec.type='button';pauseRec.id='rec-pause';pauseRec.hidden=true;$('#voice-send').before(pauseRec);
pauseRec.onclick=()=>{
 const r=recording;if(!r||!r.locked||r.ended)return;
 if(r.rec.state==='recording'){
  r.rec.pause();r.paused=Date.now();pauseRec.textContent='Продолжить';signal(null)
 }else if(r.rec.state==='paused'){
  r.start+=Date.now()-r.paused;r.paused=0;r.rec.resume();pauseRec.textContent='Пауза';signal(r.video?'round':'voice')
 }
};
function lockVoice(){
 if(gesture)gesture.locked=true;
 if(!recording)return;
 recording.locked=true;pauseRec.hidden=false;pauseRec.textContent=recording.paused?'Продолжить':'Пауза';$('#voice-tip').textContent='';$('#voice-send').hidden=false
}
async function startVoice(touch=null){
 const c=thread(),g=generation,video=roundMode;if(!c||recording||requestingMic||uploading)return;
 let stream,cam;requestingMic=true;$('#float-hint')?.remove();
 try{
  if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)throw Error('unsupported');
  if(video){
   view.hidden=false;cameraStage.hidden=false;cameraStage.append(voiceBar);
   cam=await lens(view,$('#flip-camera'),'round',lockVoice,()=>{cancelVoice();hint('Камера недоступна')});
   stream=cam.stream
  }else stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!current(c)||g!==generation||document.hidden||(video&&cameraStage.hidden)||(touch&&touch!==gesture)){
   stream.getTracks().forEach(t=>t.stop());cam?.close();closeStage();return
  }
  const rec=new MediaRecorder(stream,video?{...recorderOptions(true),videoBitsPerSecond:1100000}:recorderOptions(false));
  const parts=[],start=Date.now(),r={rec,stream,cam,send:false,locked:!touch||touch.locked,video,start};
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  rec.onstop=()=>{
   if(recording===r)cancelVoice();
   if(r.send&&current(c)&&generation===g)upload(new Blob(parts,{type:(rec.mimeType||parts[0]?.type||(video?'video/mp4':'audio/mp4')).split(';')[0]}),video?'round':'voice',c)
  };
  rec.onerror=()=>{if(recording===r){cancelVoice();hint('Запись прервана.')}};
  rec.start(1000);recording=r;pauseRec.hidden=true;closeStickers();signal(video?'round':'voice');$('#message-status').textContent='';
  $('#message-form').hidden=true;$('#voice-bar').hidden=false;$('#voice-time').textContent='0:00';
  $('#voice-tip').textContent='↑ Закрепить';$('#voice-send').hidden=true;
  if(r.locked)lockVoice();

  r.timer=setInterval(()=>{
   const n=Math.floor(((r.paused||Date.now())-r.start)/1000);
   $('#voice-time').textContent=formatSeconds(n);
   if(n>=(video?120:1800)){clearInterval(r.timer);lockVoice();r.ended=true;pauseRec.hidden=true;if(rec.state==='recording')rec.pause();stream.getTracks().forEach(t=>t.enabled=false);$('#voice-tip').textContent='Лимит';signal(null)}
  },200)
 }catch(e){cam?.close();stream?.getTracks().forEach(t=>t.stop());closeStage();hint(e.message==='unsupported'?'Браузер не поддерживает запись.':video?'Проверьте доступ к камере и микрофону.':'Проверьте доступ к микрофону.')}
 finally{requestingMic=false}
}
for(const type of ['contextmenu','selectstart','dragstart']){
 document.addEventListener(type,e=>{if(gesture||recording||e.target.closest?.('#mic-btn,#voice-bar,#record-stage'))e.preventDefault()},true)
}
mic.addEventListener('touchstart',e=>{if(e.cancelable&&e.touches.length===1)e.preventDefault()},{passive:false});

mic.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||recording||requestingMic||uploading)return;
 e.preventDefault();mic.setPointerCapture?.(e.pointerId);const p=gesture={id:e.pointerId,x:e.clientX,y:e.clientY,hold:false,locked:false};
 p.timer=setTimeout(()=>{if(gesture===p){p.hold=true;startVoice(p)}},240)
});
document.addEventListener('pointermove',e=>{
 const p=gesture;if(!p||e.pointerId!==p.id||p.locked)return;
 if(p.x-e.clientX>95){cancelVoice();return}
 if(p.y-e.clientY>58){clearTimeout(p.timer);lockVoice();if(!p.hold){p.hold=true;startVoice(p)}}
});
document.addEventListener('pointerup',e=>{
 const p=gesture;if(!p||e.pointerId!==p.id)return;clearTimeout(p.timer);
 if(!p.hold){gesture=null;roundMode=!roundMode;modeIcon();hint(roundMode?'Удерживайте для записи кружка':'Удерживайте для записи голоса');return}
 if(p.locked){if(recording)gesture=null;return}
 const ready=recording&&Date.now()-recording.start>=400;
 cancelVoice(ready);if(!ready){if(requestingMic)closeStage();hint('Удерживайте кнопку чуть дольше')}
});
document.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId&&!gesture.locked){cancelVoice();if(requestingMic)closeStage()}});
mic.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&!gesture)startVoice()});
$('#voice-cancel').addEventListener('click',()=>cancelVoice());
$('#cancel-camera').onclick=()=>cancelVoice();
$('#voice-send').addEventListener('click',()=>cancelVoice(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(recording||gesture))cancelVoice()});
function voicePlayer(slot,el,m){
 const box=document.createElement('div');box.className='wave-player';
 box.innerHTML='<button class="wave-toggle" aria-label="Воспроизвести">▶</button><div class="wave-info"><div class="wave-line"><input type="range" min="0" max="1000" value="0" aria-label="Перемотка"></div><small>0:00</small></div><button class="speed" aria-label="Скорость">1×</button>';
 const toggle=box.querySelector('.wave-toggle'),time=box.querySelector('small'),line=box.querySelector('.wave-line'),range=box.querySelector('input'),speed=box.querySelector('.speed');
 let barsSeed=0;const bars=Array.from({length:38},()=>{const x=document.createElement('i');x.style.height=(6+Math.round(17*Math.sin((barsSeed++)*1.72)**2))+'px';line.append(x);return x});
 const redraw=()=>{
  const length=Number.isFinite(el.duration)?el.duration:0,n=el.currentTime||0;
  range.value=length?1000*n/length:0;time.textContent=(n?formatSeconds(n)+' / ':'')+formatSeconds(length);
  bars.forEach((b,i)=>b.classList.toggle('heard',i<range.value*.038))
 };
 let sampled=false;
 toggle.onclick=async()=>{
  if(!el.paused){el.pause();return}
  for(const other of document.querySelectorAll('.wave-player audio,.video-round'))if(other!==el)other.pause();
  try{await el.play()}catch{slot.innerHTML='<button class="file-card" data-file="'+m.id+'">↓ Скачать запись</button>';return}
  if(!sampled){
   sampled=true;let ctx;
   try{
    const blob=await (await fetch(el.src)).blob();if(blob.size>3500000)return;
    ctx=new OfflineAudioContext(1,1,12000);
    const buffer=await ctx.decodeAudioData(await blob.arrayBuffer()),samples=buffer.getChannelData(0),part=Math.floor(samples.length/bars.length);
    const peaks=bars.map((_,i)=>{let peak=0;for(let n=0;n<part;n+=4)peak=Math.max(peak,Math.abs(samples[i*part+n]));return Math.sqrt(peak)});
    const max=Math.max(.001,...peaks);bars.forEach((b,i)=>b.style.height=4+peaks[i]/max*22+'px')
   }catch{}
  }
 };
 el.onplay=()=>{toggle.textContent='Ⅱ';toggle.ariaLabel='Пауза'};
 el.onpause=()=>{toggle.textContent='▶';toggle.ariaLabel='Воспроизвести'};
 el.ontimeupdate=el.ondurationchange=redraw;
 el.onloadedmetadata=()=>{if(el.duration===Infinity){el.currentTime=1e7;el.onseeked=()=>{el.onseeked=null;el.currentTime=0}}redraw()};
 range.oninput=()=>{if(Number.isFinite(el.duration))el.currentTime=el.duration*range.value/1000};
 speed.onclick=()=>{el.playbackRate=({1:1.5,1.5:2,2:3,3:.5,0.5:.75,0.75:1.25,1.25:1})[el.playbackRate]||1;speed.textContent=el.playbackRate+'×'};
 box.append(el);slot.replaceChildren(box);redraw()
}

let menuId=null,hold=null;
function hideMenu(){clearTimeout(hold);$('#msg-menu').hidden=true;menuId=null;threadMenu=null}
function showMenu(m,x,y){
 const menu=$('#msg-menu'),own=m.sender_id===user.id;
 threadMenu=null;menuId=m.id;
 const options=m.live_geo?[]:[['copy','Копировать'],['favorite','В избранное'],['forward','Переслать']];if(m.protected||m.single_view)options.splice(0,options.length);
 if(m.media==='photo'&&own&&!m.forwarded)options.push(['replace','Заменить фото']);
 if(m.media==='voice'&&!$('#private-compose').hidden)options.push(['second','Ответить с этой секунды']);
 if((videoFile(m)||m.media==='round')&&peer)options.push(['together','Смотреть вместе']);
 if(own||activeRoom?.kind==='group')options.push(['info','Кто прочитал']);
 if(!$('#private-compose').hidden)options.unshift(['reply','Ответить']);
 if(own&&!m.single_view&&!m.media&&!m.live_geo&&!m.forwarded&&!isSticker(m.body))options.push(['edit','Изменить']);
 if(m.media)options.push(['save','Скачать']);
 if(!threadRows.has(m.id)&&!m.media)options.unshift(['view','Посмотреть']);
 if(own||peer||activeRoom?.owner_id===user.id)options.push(['pin',m.pinned_at?'Открепить':'Закрепить']);
 if(own||canManage(activeRoom))options.push(['delete','Удалить']);
 putMenu('<div class="mark-strip">'+marks.map(mark=>'<button data-emoji="'+mark+'">'+mark+'</button>').join('')+'</div><div class="menu-name">'+new Date(m.created_at).toLocaleString(locale(),{dateStyle:'medium',timeStyle:'short'})+'</div>'+options.map(menuItem).join(''),x,y);
}
const listBox=$('#private-messages');
// Keep the editor independent from network latency. A retry uses the original message ID.
const sending=new Map();
let reconcileTimer;
function paintSending(){
 for(const row of listBox.querySelectorAll('.nx-sending'))row.remove();
 for(const [id,entry] of sending){
  if(!current(entry.c))continue;
  if(threadRows.has(id)){sending.delete(id);continue}
  if(windowState.after)continue;
  listBox.querySelector('.empty-search')?.remove();
  const el=document.createElement('div');el.className='private-msg out nx-sending';if(!entry.drawn){entry.drawn=true;el.classList.add('nx-flight')}
  el.innerHTML='<div class="private-bubble"><span></span><time></time></div>';
  el.querySelector('span').innerHTML=entry.opt.hidden?'Скрытое сообщение':rich(entry.msg.body);
  const time=el.querySelector('time');
  time.textContent=entry.error?'Не отправлено':entry.ack?'Отправлено':'Отправка…';
  if(entry.error){
   const retry=document.createElement('button');retry.textContent='Повторить';retry.onclick=()=>deliver(entry);
   const clear=document.createElement('button');clear.ariaLabel='Убрать';clear.innerHTML=line('close');
   clear.onclick=()=>{sending.delete(id);el.remove()};
   time.append(retry,clear)
  }
  listBox.append(el)
 }
}
async function deliver(entry){
 const {c,msg,opt,g}=entry;
 if(g!==generation||entry.busy)return;
 entry.error=false;entry.busy=true;
 paintSending();if(current(c)){if(windowState.after)loadThread('latest');else tail.end()}
 try{
  const result=await transmit(c,{...msg},opt);
  if(result.error&&result.error.code!=='23505')throw result.error;
  if(g!==generation)return;
  entry.ack=true;paintSending();
  clearTimeout(reconcileTimer);
  reconcileTimer=setTimeout(()=>{
   if(g!==generation)return;
   if(thread()&&[...sending.values()].some(e=>e.ack&&current(e.c)))loadThread();
   if(!liveReady){refresh();refreshRooms()}
  },140);
  setTimeout(()=>{if(sending.get(msg.id)===entry){sending.delete(msg.id);if(current(c))paintSending()}},45000)
 }catch(err){
  if(g!==generation)return;
  entry.error=true;paintSending();hint(errText(err));if(c.k==='room'&&current(c))roomRules(activeRoom)
 }finally{entry.busy=false}
}
function queueText(form){
 const c=thread(),input=$('#message-body'),body=input.value.trim(),opt=form.optionsToSend||{};
 form.optionsToSend=null;
 if(!c||!body||!unlocked||!profile||locked())return;
 if(getPrefs(c).blocked){hint('Сначала разблокируйте пользователя');return}
 if(body.length>4000){hint('До 4000 символов в сообщении');return}
 const msg={id:crypto.randomUUID(),body,reply_id:replyTo?.id||null,[c.k==='room'?'room_id':'recipient_id']:c.t};
 const entry={g:generation,c,msg,opt};
 input.value='';input.style.height='';drafts.delete(prefKey(c.k,c.t));setReply(null);signal(null);
 $('#message-status').textContent='';
 sending.set(msg.id,entry);deliver(entry)
}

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
// A receipt, thumbnail or restored viewport can scroll the list while a menu is open.
// Dismiss on intentional movement only. Pointerdown outside is handled above.
for(const type of ['wheel','touchmove'])viewBox.addEventListener(type,()=>{
 if(menuId)hideMenu()
},{passive:true});
viewBox.addEventListener('keydown',e=>{if(['PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key))hideMenu()});
window.addEventListener('resize',hideMenu);
$('#msg-menu').addEventListener('click',async e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(threadMenu){const chat=threadMenu;hideMenu();return chatCommand(chat,btn.dataset.cmd)}
 const m=threadRows.get(menuId)|| (pin?.id===menuId?pin:null),c=thread();hideMenu();if(!m||!c)return;
 try{
  if(btn.dataset.emoji)return react(m,btn.dataset.emoji);
  switch(btn.dataset.cmd){
   case 'info':return receipts(m);
   case 'replace':return replacePicture(m,c);
   case 'second':{const a=listBox.querySelector('[data-message="'+m.id+'"] audio');setReply(m);const i=$('#message-body'),v=Math.floor(a?.currentTime||0);i.value='['+Math.floor(v/60)+':'+String(v%60).padStart(2,'0')+'] '+i.value;break}
   case 'together':return watchTogether({m,c,plus,src:()=>fetchFile(m,c),current});
   case 'favorite':await saveMessage(c,m);break;
   case 'reply':setReply(m);break;
   case 'forward':forward(m);break;
   case 'view':modal('Закреплённое сообщение','<div class="private-bubble">'+(textMessage(m.body))+'</div>');break;
   case 'save':return downloadFile(m);
   case 'copy':await navigator.clipboard.writeText(m.hidden_body&&revealed.has(m.id)?m.hidden_body:m.body);notice('NEX','Скопировано',null,{quiet:true});break;
   case 'pin':{
    const r=await sb.rpc('nex_pin',{k:c.k,mid:m.id,enabled:!m.pinned_at});
    if(r.error||!r.data)throw Error();if(current(c))loadThread();break
   }
   case 'delete':confirmErase(m.id,c);break;
   case 'edit':beginEdit(m);break;
  }
 }catch{$('#message-status').textContent='Не удалось выполнить действие.'}
});
function confirmErase(id,c){
 modal('Удалить сообщение?','<p class="auth-note">Сообщение исчезнет у всех участников.</p><form id="nex-erase"><input type="hidden" name="record_id" value="'+esc(id)+'"><input type="hidden" name="kind" value="'+c.k+'">'+submit('Удалить')+'</form>')
}
listBox.addEventListener('click',e=>{
 const m=targetRow(e);if(!m||menuId)return;
 if(e.target.dataset.react)return react(m,e.target.dataset.react);
 if(e.target.dataset.jump)jumpMessage(e.target.dataset.jump);
 if(e.target.dataset.file)downloadFile(m);
 if(e.target.dataset.retry)fillSlot(e.target.parentElement,m);
 if(e.target.dataset.photoOpen){
  const m=threadRows.get(e.target.dataset.photoOpen);
  if(m&&canSee(m))gallery(m,e.target.src)
 }
});
function paintPin(){
 const bar=$('#pinned-bar');$('#pin-strip').hidden=bar.hidden=!pin;
 if(!pin)return;
 const number=pinsInChat.length>1?' · '+(pinsInChat.indexOf(pin)+1)+'/'+pinsInChat.length:'';
 const html='<b>Закреплённое сообщение'+number+'</b><span>'+esc(preview(pin))+'</span>';
 if(bar.dataset.id===pin.id&&bar.dataset.html===html)return;
 bar.dataset.id=pin.id;bar.dataset.html=html;bar.innerHTML=html;
 $('#pin-list').innerHTML=line('pin');
 if(pin.media==='photo'&&!pin.hidden_body){
  const id=pin.id;fetchFile(pin,thread()).then(url=>{
   if(pin?.id===id&&!bar.querySelector('img')){const img=new Image();img.alt='';img.src=url;bar.prepend(img)}
  }).catch(()=>{})
 }
}
$('#pinned-bar').onclick=()=>{if(pin){jumpMessage(pin.id);if(pinsInChat.length>1){pin=pinsInChat[(pinsInChat.indexOf(pin)+1)%pinsInChat.length];paintPin()}}};
$('#pin-list').onclick=()=>{
 const d=popup('Закреплённые сообщения','<div class="nx-directory"></div>');
 for(const m of pinsInChat){
  const b=document.createElement('button');b.className='pick-person';
  b.innerHTML='<span>'+esc(preview(m))+'<small>'+esc(fullDate(m.created_at))+'</small></span>'+line('pin');
  b.onclick=()=>{d.close();jumpMessage(m.id)};d.querySelector('.nx-directory').append(b)
 }
};
setInterval(()=>{if(unlocked&&thread()&&!locked())refreshGeo(sb)},6500);

let currentPack=0;
function closeStickers(){if(localAction==='sticker')signal(null);
 $('#sticker-panel').hidden=true;$('#sticker-panel').replaceChildren();$('.sticker-toggle').setAttribute('aria-expanded','false');
}
const stickerKey=()=> 'nex.my.stickers.'+user.id;
function myStickers(){try{return JSON.parse(localStorage.getItem(stickerKey())||'[]').filter(s=>/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(s))}catch{return []}}
async function stickerPreview(file,c){
 try{
  const png=await cutSticker(file);if(!current(c))return;
  const reader=new FileReader();reader.onload=()=>{
   if(!current(c))return;
   const d=popup('Стикер','<div class="nx-fields"><img alt="Вырезанный стикер" style="max-width:210px;max-height:225px;margin:auto"><p>Лучше всего получается на однотонном фоне. Стикер хранится в этом браузере.</p><button class="form-primary">Добавить и отправить</button></div>');
   d.querySelector('img').src=reader.result;
   d.querySelector('.form-primary').onclick=()=>{
    if(!current(c))return;
    try{localStorage.setItem(stickerKey(),JSON.stringify([reader.result,...myStickers().filter(x=>x!==reader.result)].slice(0,12)))}catch{hint('В браузере нет места для набора')}
    d.close();upload(png,'photo',c,{caption:'Стикер'})
   }
  };reader.readAsDataURL(png)
 }catch{hint('Попробуйте фото на однотонном фоне')}
}
function openStickers(p=currentPack){
 if(!unlocked||(!peer&&!activeRoom)||$('#private-compose').hidden||!packs[p])return;
 currentPack=p;signal('sticker');
 const panel=$('#sticker-panel');
 panel.innerHTML='<div class="pack-switch">'+packs.map((name,i)=>'<button type="button" data-nex="pack" data-pack="'+i+'" aria-pressed="'+(i===p)+'">'+name+'</button>').join('')+'<button type="button" data-nex="stickers" aria-label="Скрыть стикеры">×</button></div><div class="sticker-grid">'+poses.map((name,i)=>'<button type="button" data-nex="send-sticker" data-pose="'+i+'" aria-label="Отправить стикер '+name+'">'+stickerArt(p,i)+name+'</button>').join('')+'</div>';
 panel.hidden=false;panel.scrollTop=0;
 const row=panel.querySelector('.pack-switch'),chosen=row.querySelector('[aria-pressed=true]');
 const mine=myStickers();
 if(mine.length){
  const button=document.createElement('button');button.textContent='Мои';button.type='button';row.prepend(button);
  button.onclick=()=>{
   const grid=panel.querySelector('.sticker-grid');grid.replaceChildren();chosen.setAttribute('aria-pressed','false');button.setAttribute('aria-pressed','true');
   for(const src of mine){
    const b=document.createElement('button'),img=new Image();img.src=src;img.alt='Мой стикер';img.style.width='64px';img.style.height='64px';img.style.objectFit='contain';b.append(img);grid.append(b);
    b.oncontextmenu=e=>{e.preventDefault();if(confirm('Убрать из набора?')){localStorage.setItem(stickerKey(),JSON.stringify(myStickers().filter(x=>x!==src)));b.remove()}};
    b.onclick=async()=>{const c=thread();closeStickers();upload(await (await fetch(src)).blob(),'photo',c,{caption:'Стикер'})}
   }
  }
 }
 row.scrollLeft=chosen.offsetLeft-row.offsetLeft-(row.clientWidth-chosen.offsetWidth)/2;
 renewMotion(panel.querySelector('.sticker-grid'));$('.sticker-toggle').setAttribute('aria-expanded','true');
}
async function sendSticker(i){
 if(!poses[i]||(!peer&&!activeRoom)||$('#private-compose').hidden)return;
 const room=activeRoom,person=peer,g=generation;
 const msg={id:crypto.randomUUID(),body:stickerLabel(currentPack,i),reply_id:replyTo?.id||null,...(room?{room_id:room.id}:{recipient_id:person.id})};
 busy=true;setReply(null);closeStickers();$('#message-status').textContent='';
 try{
  const result=await sb.from(room?'nex_room_messages':'nex_messages').insert(msg);
  if(result.error)throw result.error;
  if(g!==generation)return;
  if((room&&room===activeRoom)||(person&&person===peer))await loadThread('latest');
  if(room)refreshRooms();else refresh();
 }catch(e){if(g===generation)$('#message-status').textContent=errText(e)}
}
$('#message-body').addEventListener('focus',closeStickers);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeStickers();if(dialog.open&&dialog.parentElement!==document.body&&!enrollment&&!issuedCodes){e.preventDefault();const back=dialog.querySelector('[aria-label=Назад]');if(back)back.click();else dialog.close()}}});
$('#start-call').innerHTML=calls.icon;
$('#start-call').onclick=()=>{if(peer&&unlocked&&!recording&&!requestingMic)calls.choose(peer)};
function openPeer(p){if(hiddenChat(user?.id,p?.id))return vault();leaveThread();closeStickers();if(!p||!profile)return;if(getPrefs({k:'dm',t:p.id}).flagged)updatePref({k:'dm',t:p.id},{flagged:false});activeRoom=null;$('#private-compose').hidden=false;$('#private-note').textContent='Личная переписка · доступ только участникам';peer=p;$('#start-call').hidden=false;lastRender='';restoreDraft();$('#message-status').textContent='';$('#peer-avatar').innerHTML=personal?.photo(thread())||avatarInner(p);personal?.activate(thread());setProfileColor($('#peer-avatar'),avatarColor(p));$('#peer-name').innerHTML=esc(p.display_name)+verified(p);$('#peer-username').textContent=p.is_official?'Официальный аккаунт NEX':p.status_text||'@'+p.username;$('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';root.classList.remove('service-mode');root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');$('#service-row').classList.remove('selected');if(dialog.open)dialog.close();if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();statusLine();checkVisit();messages();readQueue();cards17(p)}
function closePeer(){if(activeRoom&&dialog.open&&dialog.querySelector('.room-hero,#nex-room-invite,#room-editor'))dialog.close();leaveThread();closeStickers();peer=null;activeRoom=null;$('#private-compose').hidden=false;lastRender='';root.classList.remove('dm-mode','in-chat');$('#private-messages').textContent='';$('#message-body').value='';if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);renderChats()}

let rooms=[],roomLast=new Map(),activeRoom=null,roomRefreshing=false,issuedCodes=null,recoveryChecked=false,qrRun=0,seenIncoming=new Set(),pendingTarget=null;
try{
 if(location.hash.startsWith('#notify=')){pendingTarget=decodeURIComponent(location.hash.slice(8));history.replaceState(null,'',location.pathname+location.search)}
 if(location.hash.startsWith('#pair='))history.replaceState(null,'',location.pathname+location.search);
}catch{}
const roomLabel=r=>r.kind==='channel'?'Канал':'Группа';
async function edge(name,action,data={},authRequired=true){
 const token=authRequired?(await currentSession())?.access_token:null;
 if(authRequired&&!token)throw Error('unauthorized');
 const r=await nexFetch(URL_BASE+'/functions/v1/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...data}),cache:'no-store'});
 const payload=await r.json().catch(()=>({error:'server'}));if(!r.ok||payload.error){const e=new Error(payload.error||'server');e.code=payload.error||'server';throw e;}return payload;
}
const callSecurity=(action,data={},authRequired=true)=>edge('nex-security',action,data,authRequired);
const callPush=(action,data={})=>edge('nex-push',action,data,true);
async function recoveryPanel(auto=false){
 if(!unlocked)return;
 if(issuedCodes){showCodes();return}
 try{
  const uid=user?.id;
  if(!auto)modal('Коды восстановления','<div class="shine"></div>');
  const state=await sb.rpc('nex_code_state').maybeSingle();
  if(!unlocked||user?.id!==uid)return;
  const result=state.data?.issued?state.data:await callSecurity('codes');if(!unlocked||user?.id!==uid)return;
  recoveryChecked=true;
  if(result.codes){issuedCodes=result.codes;showCodes();return}
  if(!auto&&dialog.open&&dialog.dataset.page==='Коды восстановления')modal('Коды восстановления','<div class="security-status"><span class="security-dot enabled"></span><div><strong>Осталось кодов: '+Number(result.remaining)+'</strong><small>Каждый действует только один раз</small></div></div><p class="auth-note">Коды показываются только при создании. Вводите код вместе с вашим @ID, если забудете пароль. Подключённая 2FA при этом остаётся включённой.</p><button class="setting-row" data-nex="regenerate-codes">Создать новые коды <span>›</span></button>');
  else await showPairOrTarget();
 }catch(e){if(!auto&&dialog.open&&dialog.dataset.page==='Коды восстановления')modal('Коды восстановления','<p class="form-error">Не удалось проверить коды. '+esc(errText(e))+'</p>'+alt('recovery-codes','Повторить'));else{notice('Безопасность NEX','Откройте настройки безопасности, чтобы получить коды восстановления.',()=>recoveryPanel(),{quiet:true});await showPairOrTarget()}}
}
function showCodes(){
 modal('Сохраните три кода','<p class="auth-note">Они помогут восстановить пароль. Каждый код одноразовый. Никому их не передавайте — повторно показать эти коды невозможно.</p><div class="recovery-list">'+issuedCodes.map((c,i)=>'<div><span>'+String(i+1)+'</span><code>'+esc(c)+'</code></div>').join('')+'</div><button class="secondary-primary" data-nex="copy-codes">Скопировать все коды</button><button class="form-primary" data-nex="ack-codes">Я сохранил коды</button>');
 dialog.classList.add('codes-open');
}
function recoveryForm(){
 modal('Восстановление пароля','<p class="gate-copy">Введите свой @ID и один из трёх кодов восстановления.</p><form id="nex-recover">'+field('Ваш @ID','username','text','placeholder="@your_id" autocomplete="off" autocapitalize="none"')+field('Код восстановления','code','text','autocomplete="off" autocapitalize="characters" maxlength="40" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"')+field('Новый пароль','password','password','minlength="8" maxlength="72" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" maxlength="72" autocomplete="new-password"')+submit('Изменить пароль')+'</form>'+alt('login','Назад ко входу'));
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
function serviceContext(){
 const id=user.id;
 return {sb,user,plus,openTarget,send:sendDirect,valid:()=>user?.id===id&&unlocked&&!locked(),
  people:()=>chats.filter(x=>!hiddenChat(id,x.person.id)).map(x=>x.person)}
}
function serviceLink(href){
 const code=serviceCode(href);
 if(code)return {code,param:'service',open:openService};
 const near=serviceCode(href,'near');
 return near?{code:near,param:'near',open:nearby}:null
}
let servicePending=serviceLink(location.href);
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!unlocked||locked()||issuedCodes)return;
 const a=e.target.closest('a.nx-url');if(!a)return;
 const link=serviceLink(a.href);if(!link)return;
 e.preventDefault();link.open(serviceContext(),link.code)
},true);
window.addEventListener('nex:unlocked',()=>{if(servicePending&&recoveryChecked)showPairOrTarget()});
async function showPairOrTarget(){
 if(!unlocked||issuedCodes)return;
 if(servicePending){
  if(locked())return;
  const link=servicePending;servicePending=null;
  const u=new URL(location.href);u.searchParams.delete(link.param);history.replaceState(history.state,'',u);
  link.open(serviceContext(),link.code);return
 }
 if(linkPending){await profileLinkOpen();return}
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
  const jsQR=(await import('./vendor/scan.js?v=180')).default;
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
const awaitingSeen=new Set(),readLogins=new Set();
const unreadLogin=d=>d.pending||!d.confirmed&&!d.seen&&!readLogins.has(d.sid);
function serviceOpen(){return unlocked&&!document.hidden&&root.matches('.service-mode.in-chat')&&$('#service-timeline').clientHeight>0}
const loginReader=new IntersectionObserver(events=>{
 if(!serviceOpen()||document.querySelector('dialog[open]'))return;
 for(const entry of events){
  if(!entry.isIntersecting||!entry.target.isConnected||entry.intersectionRatio<.5)continue;
  const sid=entry.target.dataset.login;
  if(sessions.some(d=>d.sid===sid&&unreadLogin(d)))markLoginRead(sid)
 }
},{threshold:.5});
function observeLogins(){
 loginReader.disconnect();
 if(serviceOpen())for(const el of document.querySelectorAll('#login-checks [data-login]'))loginReader.observe(el)
}
async function markLoginRead(sid){
 if(awaitingSeen.has(sid)||sessions.find(a=>a.sid===sid)?.pending)return;
 const g=generation;
 awaitingSeen.add(sid);
 try{
  const {data,error}=await sb.rpc('nex_devices',{decision:'seen',sid});
  if(g!==generation||!unlocked||error||!data?.seen)return;
  readLogins.add(sid);drawLogins()
 }finally{if(g===generation)awaitingSeen.delete(sid)}
}
document.addEventListener('visibilitychange',observeLogins);
document.addEventListener('close',()=>{if(serviceOpen())observeLogins()},true);
let sessions=[],sessionCheck=0,reviewSeq=0,releaseTimer,reviewWriting=false;
function resetPersonal(){
 reviewSeq++;loginReader.disconnect();awaitingSeen.clear();readLogins.clear();sessions=[];sessionCheck=0;reviewWriting=false;
 clearTimeout(releaseTimer);$('.new-options')?.dismiss();
 $('#login-checks').replaceChildren();delete $('#login-checks').dataset.snapshot;$('#service-unread').hidden=true;$('#service-unread').textContent='';
 $('#session-date').textContent='';$('#session-preview').textContent='Входы и безопасность аккаунта'
}
function showRelease(){
 clearTimeout(releaseTimer);
 const v=$('.sidebar-footer .version')?.textContent?.trim();
 if(!unlocked||!v)return;
 try{if(['never',v].includes(localStorage.getItem('nex.seen.update')))return}catch{}
 if(document.hidden||busy||issuedCodes||document.querySelector('dialog[open]')||thread()||root.classList.contains('saved-mode')){
  releaseTimer=setTimeout(showRelease,4000);return
 }
 const dlg=popup('Вышла новая версия NEX '+v,'<div class="release-info"><img src="./icons/news.svg?v=180" width="56" alt=""><p>В «Сервисах NEX» можно открыть запись на услуги по ссылке и создать бота, который отвечает на команды, даже когда вы вышли из NEX. Для обмена контактом покажите QR из Nearby и подтвердите запрос.</p></div><div class="install-note"><strong>Как переустановить NEX на iPhone</strong><p>Если с экрана «Домой» запускается старая версия, сохраните черновики и проверьте, что помните пароль. После переустановки может потребоваться вход.</p><ol><li>Зажмите значок NEX и удалите веб‑приложение с экрана «Домой».</li><li>Откройте <a href="'+REDIRECT+'" target="_blank" rel="noopener">NEX в Safari</a> и нажмите «Поделиться».</li><li>Выберите «На экран Домой» → «Добавить». Откройте NEX с нового значка.</li></ol></div><label class="release-stop"><input type="checkbox">Больше не показывать</label><button class="form-primary">Понятно</button>');
 dlg.classList.add('release-news');
 dlg.querySelector('.dismiss').hidden=true;
 dlg.oncancel=e=>e.preventDefault();
 dlg.querySelector('.form-primary').onclick=()=>{
  try{localStorage.setItem('nex.seen.update',dlg.querySelector('input').checked?'never':v)}catch{}
  dlg.close();
  if(unlocked&&sessions.some(unreadLogin))announceLogin()
 }
}
function announceLogin(){
 const d=sessions.find(unreadLogin);if(!d||document.hidden||$('.release-news[open]'))return;
 try{if(localStorage.getItem('nex.login.seen')===d.sid)return;localStorage.setItem('nex.login.seen',d.sid)}catch{}
 if(root.classList.contains('service-mode'))return;
 notice('NEX','Вход выполнен с известного вам устройства?',()=>{window.dispatchEvent(new Event('nex:close-settings'));$('#service-row').click()},{quiet:true,kind:'security'})
}
function drawLogins(){
 const unverified=sessions.filter(unreadLogin);
 const unread=$('#service-unread'),box=$('#login-checks'),timeline=$('#service-timeline');
 const wasBottom=timeline.scrollHeight-timeline.scrollTop-timeline.clientHeight<125;
 unread.hidden=!unverified.length;unread.textContent=unverified.length||'';
 unread.ariaLabel='Непрочитанных входов '+unverified.length;
 if($('.folder.active')?.dataset.action==='unread'){
  $('#service-row').hidden=unread.hidden;renderChats()
 }
 $('#session-date').textContent=sessions[0]?clock(sessions[0].started):'';
 $('#session-preview').textContent=unverified.length?'Проверьте вход в аккаунт':sessions.length?'Нет новых входов':'Входы и безопасность аккаунта';
 const card=(d,full)=>{
  const info=d.here?deviceInfo():deviceInfo(d.agent||'');
  return '<article data-login="'+esc(d.sid)+'" class="login-review'+(d.confirmed&&!d.pending?' approved':'')+'">'+(full?(d.pending?'<strong>Разрешить доступ новому устройству?</strong>':d.confirmed?'<strong>'+line('shield')+' Вход подтверждён</strong>':'<strong>Вход выполнен с известного вам устройства?</strong>'):'')+'<div>'+info.icon+'<span><b>'+esc(d.nickname||info.platform)+' · '+esc(info.browser)+'</b><small>'+esc(fullDate(d.started))+(d.here?' · Это устройство':'')+'</small></span></div><footer>'+(full?'':'<button data-rename="'+esc(d.sid)+'">Имя</button>')+(d.confirmed&&!d.pending?'':'<button data-review="confirm" data-session="'+esc(d.sid)+'">'+(d.pending?'Разрешить':'Да, моё устройство')+'</button>')+'<button data-review="end" data-session="'+esc(d.sid)+'">'+(d.pending?'Отклонить':'Завершить сеанс')+'</button></footer></article>'
 };
 // Keep visible actions usable until the reader leaves the service channel.
 const retained=serviceOpen()?new Set([...box.querySelectorAll('[data-login]')].map(el=>el.dataset.login)):new Set();
 const content=sessions.filter(d=>unreadLogin(d)||retained.has(d.sid)).reverse().map(d=>card(d,true)).join('')||
  '<p class="auth-note">Новых входов нет. Активные сеансы доступны в разделе «Мои устройства».</p>';
 if(box.dataset.snapshot!==content){
  box.dataset.snapshot=content;box.innerHTML=content;
  if(wasBottom||unverified.length)timeline.scrollTop=timeline.scrollHeight
 }
 observeLogins();
 const devices=$('#other-devices');
 if(devices)devices.innerHTML=sessions.map(d=>card(d,false)).join('')
}
async function reviewLogins(decision='list',sid=null){
 if(!unlocked||!user||(document.hidden&&decision==='list')||reviewWriting)return;
 const seq=++reviewSeq,g=generation;reviewWriting=decision!=='list';
 try{
  const {data,error}=await sb.rpc('nex_devices',{decision,sid});
  if(g!==generation||seq!==reviewSeq||!unlocked)return;
  if(error?.code==='42501'&&error.message==='inactive session'){
   const access=await sb.rpc('nex_access',{action:'status'});
   if(g!==generation)return;
   if(access.data?.waiting)return syncSession(await currentSession())
  }
  if(data?.signedOut||error?.code==='42501'&&error.message==='inactive session'){
   await sb.auth.signOut({scope:'local'}).catch(()=>{});
   if(g===generation)await syncSession(null);
   hint('Сеанс завершён');return
  }
  if(error||!Array.isArray(data?.sessions))throw Error();
  sessionCheck=Date.now();sessions=data.sessions;drawLogins();
  if(decision==='list')announceLogin();else hint(decision==='confirm'?'Устройство подтверждено':'Сеанс завершён')
 }catch{if(g===generation&&decision!=='list')hint('Не удалось изменить сеанс. Повторите ещё раз.')}
 finally{if(seq===reviewSeq)reviewWriting=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-sessionCheck>8000)reviewLogins()});
setInterval(()=>{if(Date.now()-sessionCheck>29000)reviewLogins()},32000);
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-review]');if(!btn||!unlocked)return;
 const sid=btn.dataset.session,d=sessions.find(x=>x.sid===sid);if(!d)return;
 if(btn.dataset.review==='confirm'){
  if(!d.pending||confirm('Вы входите с этого устройства? Ему станет доступна ваша переписка.'))return reviewLogins('confirm',sid);
  return
 }
 const check=popup('Завершить сеанс?','<p class="auth-note">'+(d.here?'Вы выйдете из NEX на этом устройстве.':'На выбранном устройстве потребуется повторный вход.')+'</p><button class="form-primary">Завершить сеанс</button>');
 check.querySelector('.form-primary').onclick=()=>{check.close();reviewLogins('end',sid)}
});
async function saveMessage(c,m){
 const g=generation,r=await sb.from('nex_saved').insert({[c.k==='dm'?'dm':'room_message']:m.id});
 if(g!==generation)return;
 if(!r.error)personal?.changed();
 hint(!r.error?'Добавлено в избранное':r.error.code==='23505'?'Уже в избранном':'Не удалось сохранить сообщение')
}
function saved(){
 if(!personal||root.classList.contains('saved-mode'))return;
 leaveThread();closeStickers();peer=null;activeRoom=null;lastRender='';
 $('#private-messages').replaceChildren();$('#message-body').value='';
 if(dialog.open)dialog.close();
 window.dispatchEvent(new Event('nex:close-settings'));
 root.classList.remove('dm-mode','service-mode');root.classList.add('in-chat','saved-mode');
 $('#channel-row').classList.remove('selected');$('#service-row').classList.remove('selected');
 if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');
 const c={k:'saved',t:user.id};if(getPrefs(c).flagged||getPrefs(c).cleared)updatePref(c,{flagged:false,cleared:null});
 personal.open();renderChats()
}

function devices(){queueMicrotask(()=>{drawLogins();reviewLogins()});const d=deviceInfo();modal('Устройства','<div class="device-card"><span>'+d.icon+'</span><div><strong>'+esc(d.platform)+' · '+esc(d.browser)+'</strong><small>Текущее устройство</small></div></div><div id="other-devices"></div><p class="auth-note">На компьютере откройте вход по QR-коду. Сканируйте код только со своего компьютера. После сканирования введите пароль на ПК.</p>'+(handheld()?'<button class="form-primary" data-nex="scan-qr">Сканировать QR-код</button>':'')+'<button class="setting-row" data-nex="security">Защита аккаунта <span>›</span></button><button class="setting-row danger" data-nex="logout-other">Завершить другие сеансы</button><p class="form-error" id="account-error" role="status"></p>')}

async function notifications(){
 const p=notificationPrefs();modal('Уведомления и звуки','<div class="settings-section"><label class="switch-row"><span><strong>Звук сообщений</strong><small>Мягкий сигнал нового сообщения</small></span><input type="checkbox" data-notification="sound" '+(p.sound?'checked':'')+'></label><label class="switch-row"><span><strong>Всплывающие уведомления</strong><small>Показывать уведомление в NEX</small></span><input type="checkbox" data-notification="popups" '+(p.popups?'checked':'')+'></label><label class="switch-row"><span><strong>Предпросмотр сообщений</strong><small>Имя отправителя и текст</small></span><input type="checkbox" data-notification="preview" '+(p.preview?'checked':'')+'></label><label class="switch-row"><span><strong>Вибрация</strong><small>'+(typeof navigator.vibrate==='function'?'Короткая в чате, двойная вне чата':'Браузер не поддерживает вибрацию. Для push проверьте настройки телефона.')+'</small></span><input type="checkbox" data-notification="vibrate" '+(p.vibrate?'checked':'')+' '+(typeof navigator.vibrate==='function'?'':'disabled')+'></label>'+rangeControl('volume','Громкость сообщений')+'<button class="setting-row" data-nex="test-notification">Проверить звук сообщения <span>›</span></button></div><div class="settings-section"><h3>Звонки</h3><label class="switch-row"><span><strong>Рингтон и гудки</strong><small>Независимо от звука сообщений</small></span><input type="checkbox" data-flow="ringtone" '+(flow.ringtone?'checked':'')+'></label>'+rangeControl('ringVolume','Громкость звонка')+'<button class="setting-row" data-nex="test-ring">Проверить рингтон <span>›</span></button></div><div class="settings-section"><h3>Уведомления устройства</h3><div id="push-status" class="auth-note">Проверяем подписку…</div><button class="form-primary" data-nex="push-on" hidden>Включить push-уведомления</button><button class="form-alt" data-nex="push-off" hidden>Отключить на этом устройстве</button><p hidden class="auth-note push-help">На iPhone откройте Safari → Поделиться → На экран «Домой». Откройте NEX с иконки и нажмите «Включить push-уведомления».</p></div><p class="form-error" id="account-error" role="status"></p>');
 const status=$('#push-status'),on=$('[data-nex=push-on]'),off=$('[data-nex=push-off]'),help=$('.push-help');
 try{
  const s=await activeSubscription();if(!status.isConnected)return;
  const active=!!s&&window.Notification?.permission==='granted';
  on.hidden=active||!pushSupported();off.hidden=!s;help.hidden=active||!/iPhone|iPad/.test(navigator.userAgent);
  status.textContent=active?'Проверяем доставку…':pushSupported()?'Уведомления выключены':'Откройте NEX в браузере с поддержкой уведомлений.';
  if(active){
   try{await syncPushPrefs(callPush,p);status.textContent='Уведомления включены и работают'}
   catch{status.textContent='Подписка есть, но сервер уведомлений не ответил.'}
  }
 }catch{status.textContent='Не удалось проверить подписку.';on.hidden=!pushSupported()}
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
  const {data,error:e}=await sb.from('nex_official_posts').select('id,title,body,art,created_at,photo_version,collected').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1000);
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
async function postImage(file,limit=480000){
 if(!file?.size||file.size>52428800||!file.type.startsWith('image/'))throw {code:'bad_photo'};
 const image=new Image(),url=URL.createObjectURL(file);
 try{
  await decodePhoto(image,file,url);
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  for(const size of [1600,1280,960,720,512]){
   const k=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));
   canvas.width=Math.max(1,Math.round(image.naturalWidth*k));canvas.height=Math.max(1,Math.round(image.naturalHeight*k));
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const result=canvas.toDataURL('image/jpeg',limit>480000?.91:.81);if(result.length<=limit)return result;
  }throw Error();
 }catch{throw {code:'bad_photo'}}finally{URL.revokeObjectURL(url)}
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-photo-for]');if(!button||!unlocked)return;
 const form=button.form,avatar=button.dataset.photoFor==='avatar';
 selectMedia(button.dataset.photoFor,async file=>{
  if(!form.isConnected)return;
  const send=form.querySelector('[type=submit]');send.disabled=true;
  try{
   if(button.dataset.photoFor==='room'){
    form.avatarData=await encodeAvatar(file,true);
    button.querySelector('.person-avatar').innerHTML='<img alt="Выбранное фото" src="'+form.avatarData+'">';form.querySelector('.red-x').hidden=false
   }else if(button.dataset.photoFor==='cover'){
    form.coverData=await postImage(file);showCover(form.querySelector('.profile-editor'),form.coverData)
   }else if(button.dataset.photoFor==='official'){
    form.album=[await postImage(file)];form.albumDirty=true;previewAlbum(form)
   }else if(avatar){
    const [url,large]=await Promise.all([encodeAvatar(file),postImage(file,800000)]);
    form.fullAvatar=large;form.avatarData=url;form.elements.remove_avatar.checked=false;
    form.querySelector('.profile-editor .person-avatar').innerHTML='<img alt="" src="'+url+'">';
   }else{
    const preview=form.querySelector('#post-preview'),src=await postImage(file);
    form.photoData=src;delete preview.dataset.photo;preview.src=src;preview.hidden=false;form.elements.remove_photo.checked=false
   }
   error('')
  }catch{error('Выберите фото JPG или PNG до 50 МБ.')}finally{send.disabled=false}
 })
});
function officialEditor(id=null){
 if(!canPublish())return;
 const post=id?posts.find(p=>p.id===String(id)):null;
 if(id&&!post)return;
 modal(post?'Редактировать публикацию':'Новая публикация','<div class="official-publish-as"><img src="./icons/news.svg?v=180" alt=""><span><strong>NEX NEWS '+badge('Официальный канал NEX')+'</strong><small>Публикация от имени канала</small></span></div><form id="nex-official-post">'+(post?'<input type="hidden" name="record_id" value="'+esc(post.id)+'">':'')+'<label class="form-field">Заголовок <small>необязательно</small><input type="text" name="title" maxlength="120" placeholder="Например, обновление NEX" value="'+esc(post?.title||'')+'"></label><button type="button" class="pick-cover" data-photo-for="official">'+sym('image')+' Добавить фото</button><div class="album-preview"></div><label class="form-field">Текст публикации<textarea name="body" rows="6" maxlength="12000" placeholder="Расскажите о новостях…">'+esc(post?.body||'')+'</textarea></label><p class="auth-note">Запись увидят все зарегистрированные пользователи мессенджера.</p>'+submit(post?'Сохранить изменения':'Опубликовать')+'</form>'+alt('close','Отмена'));
 albumEditor(post)
}
function officialDelete(id){
 if(!canPublish()||!posts.some(p=>p.id===String(id)))return;
 modal('Удалить публикацию?','<p class="auth-note">Публикация исчезнет из официального канала у всех пользователей. Это действие нельзя отменить.</p><form id="nex-official-delete"><input type="hidden" name="record_id" value="'+esc(id)+'">'+submit('Удалить публикацию')+'</form>'+alt('close','Отмена'));
}
async function refreshRooms(){
 if(!unlocked)return;if(roomRefreshing){roomsPending=true;return}roomRefreshing=true;const g=generation;
 try{
  const [r,totals]=await Promise.all([sb.from('nex_rooms').select('id,owner_id,kind,title,description,created_at,avatar_url').order('created_at',{ascending:false}),sb.rpc('nex_room_totals')]);
  if(r.error)throw r.error;if(g!==generation)return;rooms=r.data||[];
  const byId=new Map((totals.data||[]).map(x=>[x.room,x]));
  for(const item of rooms)item.stats=byId.get(item.id);
  if(!document.hidden&&rooms.some(x=>x.stats?.pending))welcomeRooms(g);
  if(activeRoom&&byId.has(activeRoom.id)){
   activeRoom=rooms.find(x=>x.id===activeRoom.id)||activeRoom;
   refreshHeader(activeRoom)
  }
  const result=await sb.from('nex_room_inbox').select('*').order('created_at',{ascending:false});if(result.error)throw result.error;if(g!==generation)return;
  const last=new Map();for(const m of result.data||[])if(!last.has(m.room_id))last.set(m.room_id,m);roomLast=last;
  if(activeRoom&&!rooms.some(r=>r.id===activeRoom.id))closePeer();
  renderChats();if(activeRoom)await roomMessages();
 }catch{}finally{roomRefreshing=false;if(roomsPending){roomsPending=false;refreshRooms()}}
}

let pickedMembers=new Map(),roomDraft=null;
const pathsSocial={
 info:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M12 11v5m0-9v.3',
 replace:'M4 8l4-4M4 8l4 4M4 8h14M20 16l-4 4m4-4-4-4m4 4H6',
 second:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M12 6v6l4 3',
 together:'M3 4h18v14H3zM10 8v6l5-3zM8 21h8',
 favorite:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z',
 edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 forward:'M3 19q2-6 10-6v5l8-8-8-7v5Q3 8 3 19Z',reply:'M21 19q-2-6-10-6v5l-8-8 8-7v5q10 0 10 11Z',
 pin:'M8 3h8l-1 7 4 5H5l4-5zM12 15v7',delete:'M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7',
 qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h4m-7 4h3m4-9v1M12 3v1',
 folder:'M2 5h8l2 3h10v12H2z',chat:'M21 11a9 8 0 0 1-13 7l-5 2 1-5a9 8 0 1 1 17-4Z',mute:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 21h4',
 flag:'M4 5h16v14H4zM4 6l8 6 8-6',view:'M2 12q10-14 20 0-10 14-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',save:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4M9 22h6',
 camera:'M3 6h12v12H3zM15 10l6-3v10l-6-3'
};
function glyph(key){return '<svg class="nex-line" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+pathsSocial[key]+'"/></svg>'}
let onlinePeople=new Set(),prefsByThread=new Map(),threadMenu=null,replyTo=null;
const prefKey=(k,t)=>k+':'+t;
const getPrefs=c=>prefsByThread.get(prefKey(c.k==='saved'?'dm':c.k,c.t))||{};
const rowThread=x=>({k:x.action==='peer'?'dm':x.action,t:x.id});
const rowPrefs=x=>getPrefs(rowThread(x));
let onlineSeq=0,visitSeq=0,pushEndpoint=null,presenceTimer;
function presenceChanged(){
 if(document.hidden||presenceTimer)return;
 presenceTimer=setTimeout(()=>{
  presenceTimer=null;
  if(!unlocked)return;
  getOnline();checkVisit();
  if(activeRoom)refreshRooms()
 },65)
}
async function getOnline(){
 if(!unlocked||document.hidden)return;
 const ids=[...new Set([peer?.id,dialog.open?shownProfile?.id:null,...chats.map(x=>x.person.id),...Array.from(document.querySelectorAll('.view-member[data-view-user]'),el=>el.dataset.viewUser)].filter(Boolean))];
 const seq=++onlineSeq,g=generation,next=new Set([user.id]);
 while(ids.length){
  const r=await sb.rpc('nex_online',{ids:ids.splice(0,300)});
  if(r.error||seq!==onlineSeq||g!==generation)return;
  for(const row of r.data||[])next.add(row.person)
 }
 onlinePeople=next;renderChats();
 if(shownProfile) $('.profile-hero')?.classList.toggle('present',next.has(shownProfile.id));
 for(const btn of document.querySelectorAll('.view-member[data-view-user]')){
  const online=next.has(btn.dataset.viewUser),status=btn.querySelector('small');
  btn.querySelector('.presence-wrap')?.classList.toggle('present',online);
  if(status)status.textContent=online?'в сети':btn.dataset.handle
 }
}
function controlsFor(c,name){
 const prefs=getPrefs(c),dm=c.k==='dm';
 const choose=(field,title,options)=>'<label>'+title+'<select name="'+field+'">'+options.map(([value,label])=>'<option value="'+value+'" '+(value===(prefs[field]||0)?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const check=(field,label)=>'<label class="blur-toggle"><input type="checkbox" name="'+field+'" '+(prefs[field]?'checked':'')+'>'+label+'</label>';
 const d=popup(name||'Настройки чата','<form class="nx-fields">'+(dm?check('contact','В моих контактах')+check('priority','Важный контакт · выше остальных')+check('protect','Запретить пересылку моих новых сообщений')+
 choose('tone','Звук сообщений',[[0,'Обычный'],[1,'Капля'],[2,'Колокол'],[3,'Низкий']])+
 choose('ringtone','Рингтон',[[0,'Обычный'],[1,'Мягкий'],[2,'Частый'],[3,'Низкий']])+
 '<button type="button" class="form-alt">Послушать рингтон</button>':'')+
 choose('ttl','Удалять мои новые сообщения',[[0,'Никогда'],[1,'Через сутки'],[7,'Через неделю'],[30,'Через 30 дней']])+
 '<p>По таймеру сообщение исчезнет у всех, в том числе из сохранённых ссылок. Уже отправленные сообщения и отдельные копии останутся.</p>'+
 (dm?check('blocked','Заблокировать пользователя')+'<p>Блокировка отключает личные сообщения и звонки в обе стороны. Общие группы останутся доступны.</p>':'')+
 '<button class="form-primary">Сохранить</button></form>');
 const form=d.querySelector('form');
 if(dm)form.querySelector('.form-alt').onclick=()=>calls.previewRingtone(+form.elements.ringtone.value);
 form.onsubmit=async ev=>{
  ev.preventDefault();const submit=form.querySelector('.form-primary');submit.disabled=true;
  const f=new FormData(form),patch={ttl:Number(f.get('ttl'))};
  if(dm)Object.assign(patch,{contact:f.has('contact'),tone:+f.get('tone'),priority:f.has('priority'),protect:f.has('protect'),blocked:f.has('blocked'),ringtone:Number(f.get('ringtone'))});
  if(await updatePref(c,patch)){d.close();hint('Настройки сохранены')}else submit.disabled=false
 }
}
async function contactsControl(){
 const own={k:'dm',t:user.id};
 const d=popup('Контакты и звонки','<div class="nx-fields"><label class="blur-toggle"><input type="checkbox">Звонки только от контактов</label><p>Чтобы добавить человека, откройте его профиль и нажмите «Контакт и звонки».</p><div class="nx-directory"></div></div>');
 const box=d.querySelector('input');box.checked=!!getPrefs(own).contacts_only;
 box.onchange=async()=>{
  box.disabled=true;
  if(!await updatePref(own,{contacts_only:box.checked}))box.checked=!box.checked;
  box.disabled=false
 };
 const items=[...prefsByThread.values()].filter(x=>x.kind==='dm'&&(x.contact||x.blocked));
 if(!items.length)return;
 const people=await sb.from('nex_profiles').select(columns).in('id',items.map(x=>x.target));
 if(!d.open)return;
 const list=d.querySelector('.nx-directory');
 if(people.error){list.textContent='Не удалось загрузить список';return}
 for(const p of people.data){
  const c={k:'dm',t:p.id},b=document.createElement('button');b.className='pick-person';
  b.innerHTML=avatar(p)+'<span>'+esc(p.display_name)+'<small>'+(getPrefs(c).blocked?'Заблокирован':'@'+esc(p.username))+'</small></span>';
  b.onclick=()=>{d.close();controlsFor(c,p.display_name)};list.append(b)
 }
}
async function callLog(){
 const id=user.id,d=popup('История звонков','<div class="nx-directory">Загрузка…</div>');
 const list=d.querySelector('.nx-directory');
 const rows=await sb.from('nex_call_log').select('*').order('stamp',{ascending:false}).limit(150);
 if(!d.open)return;
 if(rows.error||!rows.data.length){list.textContent=rows.error?'Не удалось загрузить звонки':'Здесь появятся новые входящие, исходящие и пропущенные вызовы.';return}
 const who=r=>r.caller===id?r.callee:r.caller;
 const names=await sb.from('nex_profiles').select(columns).in('id',[...new Set(rows.data.map(who))]);
 if(!d.open)return;
 const people=new Map((names.data||[]).map(p=>[p.id,p]));
 list.replaceChildren();
 for(const r of rows.data){
  const p=people.get(who(r)),out=r.caller===id;
  const missed=!out&&r.state==='missed';
  const label=missed?'Пропущенный':(out?'Исходящий':'Входящий')+({declined:' · отклонён',missed:' · без ответа',ringing:' · вызов'}[r.state]||'');
  const b=document.createElement('button');b.className='pick-person';b.disabled=!p;
  b.innerHTML=(p?avatar(p):'')+'<span>'+esc(p?.display_name||'Пользователь')+'<small class="'+(missed?'nx-missed':'')+'">'+label+' · '+(r.video?'видео':'аудио')+'</small><small>'+esc(fullDate(r.stamp))+callDuration(r)+'</small></span>'+calls.icon;
  b.onclick=()=>{d.close();calls.choose(p)};list.append(b)
 }
}

async function loadPrefs(){
 const g=generation,r=await sb.from('nex_thread_prefs').select('*').eq('actor',user.id);
 if(!r.error&&g===generation){prefsByThread=new Map(r.data.map(x=>[prefKey(x.kind,x.target),x]));renderChats()}
}
async function updatePref(c,patch){
 const g=generation;
 const kind=c.k==='saved'?'dm':c.k;
 const r=await sb.from('nex_thread_prefs').upsert({kind,target:c.t,...patch},{onConflict:'actor,kind,target'}).select().single();
 if(g!==generation)return;
 if(r.error){notice('Чаты','Не удалось сохранить изменение.',null,{quiet:true});return}
 prefsByThread.set(prefKey(kind,c.t),r.data);renderChats();
 if(patch.cleared){if(current(c))closePeer();drafts.delete(prefKey(c.k,c.t))}
 return true
}
function threadOptions(c,x,y){
 const self=c.k==='saved';
 const p=getPrefs(c);hideMenu();threadMenu=c;
 const name=self?'Избранное':c.k==='room'?rooms.find(r=>r.id===c.t)?.title:chats.find(r=>r.person.id===c.t)?.person.display_name;
 putMenu('<div class="menu-name">'+esc(name)+'</div>'+[
 ['camera','Фото и фон чата'],['folder','Папки с чатами'],['flag',p.flagged?'Снять отметку':'Пометить как новое'],['pin',p.pinned?'Открепить':'Закрепить'],
 ...(!self?[['mute',p.muted?'Включить уведомления':'Выключить уведомления'],['edit',c.k==='room'?'Автоудаление':'Настройки чата']]:[]),['delete','Удалить у меня']].map(menuItem).join(''),x,y);
}
function channelGesture(container){
 let timer,origin,suppressUntil=0;
 // Only swallow the click synthesized by the *same* long press.
 container.addEventListener('pointerdown',()=>{suppressUntil=0},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')suppressUntil=0});
 const open=(row,e)=>{clearTimeout(timer);suppressUntil=Date.now()+650;threadOptions({k:row.dataset.nex==='peer'?'dm':row.dataset.nex,t:row.dataset.id},e.clientX,e.clientY)};
 container.addEventListener('contextmenu',e=>{const row=e.target.closest('.real-chat');if(row){e.preventDefault();open(row,e)}});
 container.addEventListener('pointerdown',e=>{const row=e.target.closest('.real-chat');if(!row||e.pointerType==='mouse')return;
 origin=e;clearTimeout(timer);timer=setTimeout(()=>open(row,e),490)});
 container.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>9)clearTimeout(timer)});
 for(const t of ['pointerup','pointercancel','pointerleave'])container.addEventListener(t,()=>clearTimeout(timer));
 container.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopPropagation()}},true);
}
channelGesture($('#real-chats'));
async function chatCommand(c,cmd){
 if(cmd==='camera')return personal?.edit(c);
 if(cmd==='folder')return chooseFolder(c);
 if(cmd==='edit')return controlsFor(c,c.k==='room'?rooms.find(x=>x.id===c.t)?.title:chats.find(x=>x.person.id===c.t)?.person.display_name);
 if(cmd==='delete'&&c.k==='saved'){
  const d=popup('Убрать «Избранное»?','<div class="nx-fields"><p>Чат исчезнет из списка до следующей заметки. Записи останутся доступны через «Новый чат» → «Избранное».</p><button class="form-primary">Убрать из списка</button></div>');
  d.querySelector('.form-primary').onclick=async()=>{
   if(await updatePref(c,{cleared:personal.savedRow().time||new Date().toISOString(),pinned:false,flagged:false})){
    d.close();if(root.classList.contains('saved-mode'))closePeer()
   }
  };return
 }
 const p=getPrefs(c);
 if(cmd==='delete'){
  const last=c.k==='dm'?chats.find(x=>x.person.id===c.t)?.last:roomLast.get(c.t);
  const stamp=last?.created_at||rooms.find(r=>r.id===c.t)?.created_at;
  if(!stamp)return;
  modal('Удалить чат у меня?','<p class="auth-note">Чат и история до этого сообщения исчезнут у вас на всех устройствах. У других участников переписка останется. Новое сообщение вернёт чат в список.</p><button id="clear-thread" class="form-primary">Удалить у меня</button>'+alt('close','Отмена'));
  $('#clear-thread').onclick=async e=>{e.target.disabled=true;if(last)await sb.rpc('nex_read',{...c,mid:last.id});dialog.close();await updatePref(c,{cleared:stamp,pinned:false,flagged:false})};return
 }
 const k={pin:'pinned',flag:'flagged',mute:'muted'}[cmd];if(k)await updatePref(c,{[k]:!p[k]})
}
function recentChats(){
 const now=Date.now();
 return chats.filter(x=>{
  const stamp=Date.parse(x.last?.created_at),cleared=getPrefs({k:'dm',t:x.person.id}).cleared;
  return !hiddenChat(user?.id,x.person.id)&&stamp>=now-30*86400000&&stamp<=now+60000&&(!cleared||stamp>Date.parse(cleared))
 }).sort((a,b)=>Date.parse(b.last.created_at)-Date.parse(a.last.created_at))
}
let pickerSeq=0;
function memberPicker(exclude=[]){
 const options=recentChats().map(x=>x.person).filter(p=>!exclude.includes(p.id)&&p.id!==user.id);
 const key=++pickerSeq;
 queueMicrotask(()=>{
  const box=$('[data-people="'+key+'"]');if(!box)return;
  const input=box.querySelector('input'),list=box.querySelector('.picker-list'),status=box.querySelector('small');
  let seq=0,all=new Map(),timer;
  const draw=(items,q,looking=false)=>{
   const seen=new Map([...pickedMembers,...options.map(p=>[p.id,p]),...items.map(p=>[p.id,p])]);
   all=new Map([...seen].filter(([id,p])=>id!==user.id&&!exclude.includes(id)&&(!q||[p.username,p.display_name].some(t=>t.toLowerCase().includes(q)))));
   status.textContent=(looking?'Поиск…':q?'Найдено · '+all.size:'Недавние чаты · 30 дней')+'   ·   Выбрано '+pickedMembers.size;
   list.innerHTML=[...all.values()].map(p=>'<label class="pick-person">'+avatar(p)+'<span>'+highlighted(p.display_name,q)+verified(p)+'<small>@'+highlighted(p.username,q)+'</small></span><input type="checkbox" name="picked" value="'+p.id+'" '+(pickedMembers.has(p.id)?'checked':'')+'></label>').join('');
   if(!all.size&&!looking)list.innerHTML='<p class="auth-note">'+(q?'Никого не нашли. Проверьте имя или @ID.':'Найдите участника по имени или @ID')+'</p>'
  };
  input.oninput=()=>{
   const q=normalize(input.value),n=++seq;clearTimeout(timer);draw([],q,!!q);
   if(!q)return;
   if(!/^[\p{L}\p{N}_ .-]{1,60}$/u.test(q)){draw([],q);return}
   timer=setTimeout(async()=>{
    const match=q.replaceAll('_','\\_');
    const lookup=(key,pat)=>sb.from('nex_profiles').select(columns).ilike(key,pat).neq('id',user.id).order('username').limit(20);
    const r=await Promise.all([lookup('username',match+'%'),lookup('display_name','%'+match+'%')]);
    if(n===seq&&box.isConnected)draw(r.flatMap(x=>x.data||[]),q)
   },220)
  };
  list.onchange=e=>{
   const t=e.target,p=all.get(t.value);
   if(t.checked&&p)pickedMembers.set(p.id,p);else pickedMembers.delete(t.value);
   input.value='';input.oninput()
  };
  input.oninput()
 });
 return '<div class="member-search" data-people="'+key+'"><input class="pulse-search" type="search" name="usernames" autocomplete="off" placeholder="Имя или @ID" aria-label="Поиск участников"><small></small><div class="picker-list"></div></div>'
}
function roomPhoto(r){
 const src=safeAvatar(r);
 return '<div class="room-photo"><button type="button" class="photo-pick" data-photo-for="room"><span class="person-avatar">'+(src?'<img alt="" src="'+src+'">':sym('camera'))+'</span>Фото '+(r.kind==='channel'?'канала':'группы')+'</button><button type="button" class="red-x" aria-label="Убрать фото" '+(src?'':'hidden')+'>'+line('close')+'</button></div>'
}
document.addEventListener('click',e=>{
 const clear=e.target.closest('.room-photo .red-x');if(!clear)return;
 clear.form.avatarData='';clear.hidden=true;clear.parentNode.querySelector('.person-avatar').innerHTML=sym('camera')
});
const canManage=r=>!!r&&(r.owner_id===user?.id||!!r.stats?.manager);
const roomPic=r=>safeAvatar(r)?'<img alt="" src="'+r.avatar_url+'">':esc(initials(r.title));
const roomAvatar=r=>'<span class="person-avatar '+(r.kind==='channel'?'channel-avatar':'group-avatar')+'">'+roomPic(r)+'</span>';
function memberCount(r){
 const n=Number(r.stats?.members);
 if(!Number.isFinite(n))return 'Уточняем состав…';
 const ending=n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2;
 const nouns=r.kind==='channel'?['подписчик','подписчика','подписчиков']:['участник','участника','участников'];
 return n+' '+nouns[ending]+' · '+Number(r.stats.online||0)+' в сети'
}
function refreshHeader(r){
 const av=$('#peer-avatar');delete av.dataset.profileColor;av.style.removeProperty('--user-color');av.classList.remove('present');
 const pic=personal?.photo({k:'room',t:r.id})||roomPic(r);if(av.innerHTML!==pic)av.innerHTML=pic;
 $('#peer-name').innerHTML=esc(r.title)+'<small class="nx-kind">'+roomLabel(r).toLowerCase()+'</small>';$('#private-compose').hidden=r.kind==='channel'&&!canManage(r);statusLine();
 if($('#room-totals'))$('#room-totals').textContent=memberCount(r)
}
async function welcomeRooms(g){
 const r=await sb.rpc('nex_invites');
 if(r.error||!unlocked||g!==generation)return;
 (r.data||[]).forEach(({room,title,kind},i)=>setTimeout(()=>{
  if(!unlocked||generation!==g)return;
  notice('NEX','Вас добавили в '+(kind==='group'?'группу':'канал')+' «'+title+'»',()=>openTarget('room:'+room))
 },i*5600))
}


const marks=['❤️','👍','😂','🔥','👏','🎉','😮','😢','👎','🤝','😍','💯'];
let reactions=[],reactionSeq=0;
function paintMarks(){
 for(const el of listBox.querySelectorAll('[data-message]')){
  const m=el.dataset.message,info=reactions.filter(r=>(r.dm||r.room)===m);
  const out=el.querySelector('.reactions');if(!out)continue;
  const html=[...new Set(info.map(r=>r.mark))].map(emoji=>{
   const same=info.filter(r=>r.mark===emoji);return '<button data-react="'+esc(emoji)+'" aria-pressed="'+same.some(r=>r.actor===user.id)+'">'+esc(emoji)+' '+same.length+'</button>'
  }).join('');
  if(out.innerHTML!==html)out.innerHTML=html
 }
}
async function fetchMarks(){
 const c=thread(),seq=++reactionSeq;if(!c||!threadRows.size)return;
 const ids=[...threadRows.keys()],requests=[];
 for(let i=0;i<ids.length;i+=75)requests.push(sb.from('nex_reactions').select('*').in(c.k,ids.slice(i,i+75)));
 const chunks=await Promise.all(requests);
 if(current(c)&&seq===reactionSeq&&chunks.every(r=>!r.error)){
  const sc=$('#private-scroll'),bottom=sc.scrollHeight-sc.scrollTop-sc.clientHeight<20;
  reactions=chunks.flatMap(r=>r.data||[]);paintMarks();
  if(bottom&&tail.following())tail.end()
 }
}
async function react(m,mark){
 if(!marks.includes(mark))return;
 const c=thread(),old=reactions.find(x=>(x.dm||x.room)===m.id&&x.actor===user.id);
 const q=sb.from('nex_reactions'),r=await(old?old.mark===mark?q.delete().eq('id',old.id):q.update({mark}).eq('id',old.id):q.insert({[c.k]:m.id,mark}));
 if(r.error)notice('Реакции','Не удалось изменить реакцию.',null,{quiet:true});
 if(current(c))fetchMarks()
}
function quote(m){
 const orig=threadRows.get(m.reply_id);
 return (m.forwarded?'<small class="forwarded">'+(m.forward_name?'Переслано от '+esc(m.forward_name):'Пересланное сообщение')+'</small>':'')+(m.reply_id?'<button class="quote" data-jump="'+m.reply_id+'">'+esc(orig?preview(orig).slice(0,120):'Перейти к сообщению')+'</button>':'')
}
let editing=null;
function beginEdit(m){
 if(!thread()||m.sender_id!==user.id||m.media)return;
 const input=$('#message-body'),bar=$('#reply-bar');
 setReply(null);closeStickers();editing={record:m,draft:input.value};
 input.value=m.hidden_body||m.body;bar.hidden=false;
 $('#message-form').classList.add('is-editing');
 bar.querySelector('b').textContent='Правка';
 bar.querySelector('span').textContent=preview(m);
 sendButton.ariaLabel='Сохранить изменения';
 input.focus({preventScroll:true});input.setSelectionRange(input.value.length,input.value.length);
 renewMotion(bar)
}
function setReply(m){
 if(editing){
  $('#message-body').value=editing.draft;editing=null;
  $('#message-form').classList.remove('is-editing');sendButton.ariaLabel='Отправить';
  $('#reply-bar b').textContent='Ответ'
 }
 replyTo=m;const el=$('#reply-bar');el.hidden=!m;
 if(m){el.querySelector('span').textContent=preview(m);$('#message-body').focus({preventScroll:true})}
}
$('#reply-bar').onclick=()=>setReply(null);
function forward(m,card=null){
 const source=thread(),g=generation,targets=[];
 for(const {person:p,last} of chats){
  const {cleared}=getPrefs({k:'dm',t:p.id});
  if(!hiddenChat(user.id,p.id)&&(!cleared||last.created_at>cleared))targets.push({k:'dm',t:p.id,name:p.display_name,icon:avatar(p)})
 }
 for(const r of rooms){
  const {cleared}=getPrefs({k:'room',t:r.id});
  if(hiddenChat(user.id,r.id)||r.kind==='channel'&&!canManage(r)||cleared&&(roomLast.get(r.id)?.created_at||r.created_at)<=cleared)continue;
  targets.push({k:'room',t:r.id,name:r.title,icon:glyph('chat')})
 }
 const contact=card?'<div class="pick-person">'+avatar(card)+'<span>'+esc(card.display_name)+verified(card)+'<small>@'+esc(card.username)+'</small></span></div><button id="share-contact" class="secondary-primary" data-social="external">'+(navigator.share?'Поделиться в другом приложении':'Скопировать ссылку')+'</button>':'';
 modal(card?'Поделиться профилем':'Переслать',contact+'<p class="auth-note">'+(targets.length?'Выберите чат NEX и подтвердите отправку.':'Пока нет доступных чатов для отправки.')+'</p><div class="picker-list">'+targets.map((p,i)=>'<button type="button" class="pick-person" data-dest="'+i+'">'+p.icon+esc(p.name)+'</button>').join('')+'</div><p id="account-error" class="form-error"></p>'+(card?'<button class="form-alt" data-social="return">В профиль</button>':''));
 const selected=new Set();
 const box=$('.picker-list');
 box.insertAdjacentHTML('afterend','<section class="nx-fields" id="nx-share" hidden>'+(!card?'<label>Комментарий<input class="pulse-search" maxlength="4000" id="nx-comment"></label><label class="blur-toggle"><input type="checkbox" id="hide-author">Скрыть имя отправителя</label>':'')+'<button class="form-primary" id="forward-send"></button></section>');
 const update=()=>{$('#nx-share').hidden=!selected.size;$('#forward-send').textContent=(card?'Отправить профиль':'Переслать')+' · '+selected.size};
 for(const b of box.querySelectorAll('[data-dest]'))b.onclick=()=>{
  const i=+b.dataset.dest;if(selected.has(i))selected.delete(i);else selected.add(i);
  b.setAttribute('aria-pressed',selected.has(i));update()
 };
 $('#forward-send').onclick=async e=>{
  const btn=e.target,hide=$('#hide-author')?.checked,note=$('#nx-comment')?.value.trim();
  if(btn.disabled||!selected.size||m.protected||m.single_view)return;
  btn.disabled=true;let file,failed=0;
  for(const i of [...selected]){
   const dest=targets[i],field=dest.k==='room'?'room_id':'recipient_id';
   const row={id:crypto.randomUUID(),body:m.body,hidden_body:m.hidden_body||null,forwarded:!card,[field]:dest.t};
   if(!card){row.forward_ref=m.id;if(hide)row.anonymous_forward=true}
   let path;
   try{
    if(m.media){
     if(!file){const result=await storage().download(mediaKey(m,source));if(result.error)throw result.error;file=result.data}
     if(generation!==g||!btn.isConnected)return;
     row.media=m.media;path=mediaKey({...row,sender_id:user.id},dest);
     const up=await storage().upload(path,file,{contentType:file.type||'application/octet-stream'});if(up.error)throw up.error
    }
    if(generation!==g||!btn.isConnected)return;
    const batch=note?[row,{id:crypto.randomUUID(),body:note,[field]:dest.t,forwarded:false,hidden_body:null,forward_ref:null,anonymous_forward:false,media:null}]:row;
    if(note){row.media??=null;row.anonymous_forward??=false}
    const r=await sb.from(msgTable(dest)).insert(batch);
    if(r.error){if(path&&r.error.code)await storage().remove([path]);throw r.error}
    selected.delete(i);box.querySelector('[data-dest="'+i+'"]').setAttribute('aria-pressed','false');
    if(current(dest))loadThread()
   }catch{failed++}
  }
  refreshRooms();refresh();
  if(!btn.isConnected)return;
  if(failed){btn.disabled=false;update();error('Не отправлено в чаты · '+failed+'. Повторить можно только для них.')}
  else{dialog.close();if(card)notice('NEX','Профиль отправлен',null,{quiet:true});else hint('Сообщение переслано')}
 }
}
function menuItem([key,label]){return '<button type="button" data-cmd="'+key+'">'+glyph(key)+'<span>'+esc(label)+'</span></button>'}
function putMenu(html,x,y){
 const menu=$('#msg-menu');menu.innerHTML=html;menu.hidden=false;
 menu.style.left=Math.max(8,Math.min(x,window.innerWidth-menu.offsetWidth-10))+'px';
 menu.style.top=Math.max(8,Math.min(y,window.innerHeight-menu.offsetHeight-10))+'px'
}

function createRoom(kind,resume=false){
 if(!resume){pickedMembers.clear();roomDraft=null}
 const group=kind==='group',title=group?'Создать группу':'Создать канал';
 modal(title,'<form id="nex-create-room">'+roomPhoto({kind,avatar_url:roomDraft?.photo})+
  '<input type="hidden" name="kind" value="'+kind+'">'+field('Название','title','text','maxlength="70" placeholder="Название" value="'+esc(roomDraft?.title||'')+'"')+
  (group?'<p class="auth-note">Шаг 1 из 2 · Фото можно добавить позже.</p>':memberPicker()+'<p class="auth-note">Публиковать смогут владелец и администраторы.</p>')+
  submit(group?'Далее':'Создать')+'</form>');
 $('#nex-create-room').avatarData=roomDraft?.photo||''
}
function chooseGroupMembers(title,photo){
 roomDraft={title,photo};
 modal('Добавить участников','<form id="nex-create-room" data-step="people">'+
  '<div class="pick-person">'+roomAvatar({title,avatar_url:photo})+'<span>'+esc(title)+'<small>Шаг 2 из 2 · Участники</small></span></div>'+
  '<input type="hidden" name="kind" value="group"><input type="hidden" name="title" value="'+esc(title)+'">'+
  memberPicker()+submit('Создать группу')+'</form>');
 $('#nex-create-room').avatarData=photo;
 $('#account-content .modal-head').insertAdjacentHTML('afterbegin','<button type="button" class="icon-btn" data-nex="group-details" aria-label="Назад">'+line('back')+'</button>')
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
function openRoom(r){if(hiddenChat(user?.id,r?.id))return vault();leaveThread();closeStickers();
 if(!r||!unlocked)return;
 if(getPrefs({k:'room',t:r.id}).flagged)updatePref({k:'room',t:r.id},{flagged:false});peer=null;activeRoom=r;personal?.activate(thread());lastRender='';restoreDraft();$('#message-status').textContent='';
 refreshHeader(r);roomRules(r);
 $('#private-note').textContent=r.kind==='channel'?'Канал · публикации команды':'Групповая переписка';
 $('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';
 root.classList.remove('service-mode');root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');$('#service-row').classList.remove('selected');if(dialog.open)dialog.close();
 if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();statusLine();roomMessages();readQueue();
}

function refreshRoomPicture(r){
 const hero=$('.room-hero');if(!hero)return;
 const html=personal?.photo({k:'room',t:r.id})||(safeAvatar(r)?roomPic(r):'');
 const current=hero.querySelector(':scope>img,:scope>.person-avatar');
 if(!current||current.dataset.snapshot===html)return;
 const tmp=document.createElement('template');tmp.innerHTML=html||roomAvatar(r);
 const next=tmp.content.firstElementChild;
 next.dataset.snapshot=html;current.replaceWith(next);hero.onclick=null;
 if(html){
  next.alt='Открыть фото';next.tabIndex=0;next.setAttribute('role','button');
  hero.onclick=e=>{if(!e.target.closest('.room-tools'))lightbox([next.src])};
  next.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next.click()}}
 }
}
async function roomInfo(){
 const r=activeRoom,c=thread();if(!r)return;
 pickedMembers.clear();
 modal(roomLabel(r),'<p class="auth-note" id="members-wait">Загрузка участников…</p>');
 const wait=$('#members-wait');
 try{
  const m=await sb.from('nex_room_members').select('user_id,is_admin').eq('room_id',r.id);if(m.error)throw m.error;
  const ids=m.data.map(x=>x.user_id),admins=new Set(m.data.filter(x=>x.is_admin).map(x=>x.user_id));
  const people=[],online=new Set([user.id]);
  for(let i=0;i<ids.length;i+=75){
   const part=ids.slice(i,i+75);
   const [q,status]=await Promise.all([sb.from('nex_profiles').select(columns).in('id',part),sb.rpc('nex_online',{ids:part})]);
   if(q.error)throw q.error;people.push(...q.data);
   for(const p of status.data||[])online.add(p.person)
  }
  if(!current(c)||!wait.isConnected||!dialog.open)return;
  const owner=r.owner_id===user.id,manager=owner||admins.has(user.id),kind=r.kind==='channel'?'канал':'группу';
  const rank=p=>p.id===r.owner_id?4:admins.has(p.id)?3:online.has(p.id)?2:1;
  people.sort((x,y)=>rank(y)-rank(x)||x.display_name.localeCompare(y.display_name));
  const tool=(name,icon,label)=>'<button type="button" data-room-act="'+name+'">'+line(icon)+'<span>'+label+'</span></button>';
  const entries=people.map(p=>{
   const creator=p.id===r.owner_id,admin=admins.has(p.id);
   return '<div class="room-person"><button class="view-member" data-view-user="'+p.id+'" data-handle="@'+esc(p.username)+'"><span class="presence-wrap '+(online.has(p.id)?'present':'')+'">'+avatar(p)+'</span><span><strong>'+esc(p.display_name)+verified(p)+'</strong><small>'+(online.has(p.id)?'в сети':'@'+esc(p.username))+'</small></span></button>'+
    (creator||admin?'<small class="role-badge">'+(creator?'Владелец':'Админ')+'</small>':'')+
    (owner&&!creator?'<button class="grant-role '+(admin?'is-admin':'')+'" data-admin="'+p.id+'" aria-label="'+(admin?'Снять права администратора':'Назначить администратором')+'">'+line('shield')+'</button>':'')+
    (manager&&!creator&&p.id!==user.id&&(owner||!admin)?'<button class="red-x" data-kick="'+p.id+'" aria-label="Убрать участника">'+line('close')+'</button>':'')+'</div>'
  }).join('');
  const list=(manager?'<button id="add-members">'+line('plus')+'Добавить участников</button>':'')+entries;
  const muted=getPrefs(c).muted;
  const picture=personal?.photo(c)||(safeAvatar(r)?roomPic(r):'');
  modal(roomLabel(r),'<div class="room-hero">'+(picture||roomAvatar(r))+
   '<h3>'+esc(r.title)+'</h3><span id="room-totals">'+esc(memberCount(r))+'</span><div class="room-tools">'+tool('mute','bell',muted?'Вкл. звук':'Выкл. звук')+tool('search','find','Поиск')+(manager?tool('edit','edit','Изменить'):'')+(!owner?tool('leave','exit','Покинуть'):'')+'</div></div>'+
   '<button class="setting-row" data-nex="chat-photo">'+sym('image')+' Фото и фон чата</button><button class="setting-row" id="room-ttl">'+line('clock')+' Автоудаление</button>'+sharedPanel(list)+(owner?'<button class="form-alt room-danger" data-room-act="delete">Удалить '+kind+'</button>':'')+'<p class="form-error" id="account-error"></p>');
  wireShared(c);
  $('#room-ttl').insertAdjacentHTML('afterend','<button class="setting-row" id="nx-govern">'+line('shield')+' Правила и история группы</button>');
  $('#nx-govern').onclick=()=>govern(r,people,owner,manager);
  const edit=()=>{
   modal('Изменить '+kind,'<form id="room-editor">'+roomPhoto(r)+field('Название','title','text','maxlength="70" value="'+esc(r.title)+'"')+submit('Сохранить')+'</form><button class="form-alt" data-nex="peer-info">Назад</button>');
   $('#room-editor').onsubmit=async ev=>{
    ev.preventDefault();const form=ev.target,values={title:form.elements.title.value.trim()};
    if(!current(c)||!values.title)return;
    const save=form.querySelector('[type=submit]');save.disabled=true;
    if(form.avatarData!==undefined)values.avatar_url=form.avatarData;
    const result=await sb.from('nex_rooms').update(values).eq('id',r.id).select('id').single();
    save.disabled=false;if(result.error){error(errText(result.error));return}
    if(!current(c))return;
    Object.assign(activeRoom,values);refreshHeader(activeRoom);renderChats();roomInfo();refreshRooms()
   }
  };
  if(manager)$('#add-members').onclick=()=>{
   pickedMembers.clear();modal('Добавить участников','<form id="nex-room-invite">'+memberPicker(ids)+submit('Добавить')+'</form><button class="form-alt" data-nex="peer-info">Назад</button>')
  };
  $('#room-ttl').onclick=()=>controlsFor(c,r.title);
  refreshRoomPicture(r);
  for(const button of dialog.querySelectorAll('[data-room-act],[data-admin],[data-kick]'))button.onclick=async()=>{
   if(!current(c))return;
   const {roomAct:action,admin,kick}=button.dataset,id=admin||kick||user.id;
   const name=people.find(p=>p.id===id)?.display_name;
   if(action==='edit')return edit();
   if(action==='search'){dialog.close();return findInThread()}
   if(action==='mute'){await updatePref(c,{muted:!muted});if(current(c))roomInfo();return}
   const removing=action==='delete',leaving=action==='leave';
   const label=removing?'Удалить '+kind:leaving?'Покинуть '+kind:kick?'Убрать участника':admins.has(id)?'Снять права администратора':'Назначить администратором';
   const note=removing?'«'+r.title+'» и вся переписка исчезнут у всех участников. Отменить удаление нельзя.':leaving?'Вы потеряете доступ к переписке в «'+r.title+'».':kick?name+' потеряет доступ к переписке.':admins.has(id)?name+' останется обычным участником.':name+' сможет управлять участниками, изменять оформление и модерировать сообщения.';
   const d=popup(label+'?','<p class="auth-note">'+esc(note)+'</p><button class="form-primary '+(admin?'':'destructive')+'">'+label+'</button>');
   d.querySelector('.form-primary').onclick=async ev=>{
    if(!current(c)||!d.open)return;
    ev.target.disabled=true;
    const members=sb.from('nex_room_members');
    const req=removing?sb.from('nex_rooms').delete().eq('id',r.id).select('id'):
      (admin?members.update({is_admin:!admins.has(id)}):members.delete()).eq('room_id',r.id).eq('user_id',id).select('user_id');
    const result=await req.single();
    if(result.error){d.querySelector('p').textContent=errText(result.error);ev.target.disabled=false;return}
    d.close();if(!current(c))return;
    if(removing||leaving){dialog.close();closePeer()}else roomInfo();
    refreshRooms()
   }
  }
 }catch(e){if(wait.isConnected)wait.textContent=errText(e)}
}


async function openTarget(target){
 if(!unlocked)return;const [kind,id]=String(target).split(':');if(!/^[a-f0-9-]{36}$/i.test(id||''))return;
 if(kind==='room'){
  const existing=rooms.find(x=>x.id===id);
  if(existing){openRoom(existing);return}
  const r=await sb.from('nex_rooms').select('*').eq('id',id).maybeSingle();
  if(r.data){openRoom(r.data);refreshRooms()}
 }
 else if(kind==='dm'){const p=await sb.from('nex_profiles').select(columns).eq('id',id).maybeSingle();if(p.data)openPeer(p.data)}
}
async function onIncoming(m,kind){
 if(!unlocked||!m?.id||m.sender_id===user?.id||seenIncoming.has(m.id))return;
 seenIncoming.add(m.id);if(seenIncoming.size>500)seenIncoming.delete(seenIncoming.values().next().value);
 const origin={k:kind,t:m.room_id||m.sender_id};
 if(m.silent||locked()||getPrefs(origin).muted||hiddenChat(user.id,origin.t))return;
 if(document.querySelector('.in-call[open]'))return;
 if(watching(origin)){playTone(true,getPrefs(origin).tone);return}
 const g=generation;
 const local=chats.find(x=>x.person.id===m.sender_id)?.person;
 const p=local?{data:local}:await sb.from('nex_profiles').select(columns).eq('id',m.sender_id).maybeSingle();
 if(document.querySelector('.in-call[open]'))return;
 if(watching(origin)){playTone(true,getPrefs(origin).tone);return}
 if(document.hidden&&await activeSubscription().catch(()=>null))return;
 if(g!==generation||!unlocked)return;
 const name=p.data?.display_name||'NEX';
 const r=kind==='room'?rooms.find(x=>x.id===m.room_id):null;
 incoming(r?.title||name,(r?name+': ':'')+safePreview(m),()=>openTarget(kind+':'+origin.t),getPrefs(origin).tone,()=>quickReply(origin,r?.title||name),kind+':'+origin.t);
}

window.addEventListener('nex:channel-open',event=>{
 queueMicrotask(()=>{if(unlocked){drawLogins();if(event.detail?.service)reviewLogins()}});
 if(!unlocked)return;
 if(event.detail?.service){
  if(!serviceOpen()){$('#login-checks').replaceChildren();delete $('#login-checks').dataset.snapshot}
  const alert=$('#nex-notice'),pending=sessions.find(unreadLogin);
  if(alert.dataset.kind==='security')alert.hidden=true;
  if(pending)try{localStorage.setItem('nex.login.seen',pending.sid)}catch{}
 }
 if(peer||activeRoom||root.classList.contains('saved-mode')){
  leaveThread();closeStickers();peer=null;activeRoom=null;lastRender='';root.classList.remove('dm-mode');
  $('#private-messages').replaceChildren();$('#message-body').value='';
  if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search)
 }
 renderChats()
});
function clearChats(){readSaved.clear();clearTimeout(readTimer);readPending.clear();stopSharing();sending.clear();resetStories();resetPersonal();profileStamp=0;forgetMedia();calls.stop();liveReady=false;endSpeech();storedOpens.clear();revealed.clear();resetFolders();onlinePeople.clear();onlineSeq++;visitSeq++;pushEndpoint=null;clearTimeout(presenceTimer);presenceTimer=null;prefsByThread.clear();shownProfile=null;profileRun++;feedRows=[];pickedMembers.clear();roomDraft=null;clearTimeout(storyTimer);leaveThread();personal=null;drafts.clear();closeStickers();searchSeq++;clearTimeout(searchTimer);directory.clear();$('#people-results').replaceChildren();
 previousDM=previousRooms='';
 peer=null;activeRoom=null;rooms=[];roomLast.clear();roomRefreshing=false;found=null;chats=[];lastRender='';refreshing=false;seenIncoming.clear();
 root.classList.remove('dm-mode','in-chat','service-mode');
 $('#private-messages').textContent='';$('#message-body').value='';$('#message-status').textContent='';
 $('#real-chats').textContent='';$('#room-chats').textContent='';$('#chat-search').value='';
 if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);
 if(channel){sb.removeChannel(channel);channel=null}
}
let initialSession=true,liveReady=false;
window.addEventListener('online',()=>{if(unlocked){loadStories();refresh();refreshRooms();refreshOfficialPosts()}else if(hasSessionHint()&&!busy&&$('#gate-content [data-nex=retry-session]'))currentSession().then(syncSession).catch(()=>{})});
setInterval(()=>{if(!liveReady&&unlocked&&!document.hidden){refresh();refreshRooms();if(root.classList.contains('saved-mode'))personal?.changed()}},4500);
function waitLogin(g){
 modal('Подтвердите новый вход','<p class="gate-copy">На доверенном устройстве откройте служебный чат NEX или «Настройки → Устройства» и нажмите «Разрешить».</p><button class="form-primary" data-nex="retry-session">Проверить</button><button class="form-alt" id="nx-recover-access">Нет доступа к устройству</button>'+alt('logout','Отменить вход'));
 const recover=$('#nx-recover-access');
 recover.onclick=async()=>{
  const backup=prompt('Введите резервный ключ подтверждения устройств. Это отключит подтверждение новых входов.');
  if(!backup||g!==generation)return;
  const r=await sb.rpc('nex_access',{action:'recover',backup:backup.trim()});
  if(r.error)return hint('Ключ не принят');if(g===generation)syncSession(await currentSession())
 };
 const check=async()=>{
  if(g!==generation||!recover.isConnected)return;
  const r=await sb.rpc('nex_access',{action:'status'});
  if(g!==generation||!recover.isConnected)return;
  if(r.data?.waiting===false||r.error?.message==='inactive session')return syncSession(await currentSession());
  setTimeout(check,4500)
 };setTimeout(check,3500)
}
async function syncSession(session){
 const initial=initialSession;initialSession=false;
 if(initial&&!session?.user&&!user&&$('#gate-content form,#qr-wait,.welcome-pal'))return;
 const g=++generation;
 if(user?.id!==session?.user?.id){recoveryChecked=false;issuedCodes=null;dialog.classList.remove('codes-open')}
 setAccess(false);clearChats();profile=null;user=session?.user||null;enrollment=null;mfaFactor=null;
 if(!user){recovering=false;issuedCodes=null;recoveryChecked=false;dialog.classList.remove('codes-open');welcome();return}
 document.body.classList.add('warming');
 try{
  const [verifiedUser,aal,r,threadPrefs]=await Promise.all([
    sb.auth.getUser(),sb.auth.mfa.getAuthenticatorAssuranceLevel(),
    sb.from('nex_profiles').select(columns+',can_publish_official').eq('id',user.id).maybeSingle(),
    sb.from('nex_thread_prefs').select('*').eq('actor',user.id)]);
  if(verifiedUser.error)throw verifiedUser.error;
  if(g!==generation)return;
  if(verifiedUser.data.user?.id!==user.id)throw Error('session mismatch');
  if(aal.error)throw aal.error;
  if(g!==generation)return;
  if(aal.data.nextLevel==='aal2'&&aal.data.currentLevel!=='aal2'){
    const factors=await sb.auth.mfa.listFactors();if(factors.error)throw factors.error;
    if(g!==generation)return;
    const totp=factors.data.totp.filter(f=>f.status==='verified');
    if(!totp.length)throw Error('missing factor');
    mfaPrompt(totp);return;
  }
  if(!r.data&&!r.error){
   const gate=await sb.rpc('nex_access',{action:'status'});if(g!==generation)return;
   if(gate.data?.waiting){waitLogin(g);return}
   if(gate.error?.message==='inactive session'){await sb.auth.signOut({scope:'local'});return syncSession(null)}
  }
  if(recovering){profile=r.data;passwordForm();return;}
  if(threadPrefs.error)throw threadPrefs.error;
  prefsByThread=new Map(threadPrefs.data.map(x=>[prefKey(x.kind,x.target),x]));
  if(g!==generation)return;
  if(r.error)throw r.error;
  profile=r.data;
  if(!profile){profileForm();return}
  $('#gate-content').textContent='';setAccess(true);window.dispatchEvent(new Event('nex:restore-section'));
  if(!matchMedia('(max-width:700px)').matches)root.classList.add('in-chat');
  $('#account-btn').innerHTML=avatar(profile)+'<span>'+esc('@'+profile.username)+'</span>'+verified(profile);loadStories();root.dataset.profileName=profile.display_name;root.dataset.profileId='@'+profile.username;root.dataset.profileAvatar=safeAvatar(profile);root.dataset.profileColor=avatarColor(profile);root.dataset.profileOfficial=String(profile.is_official===true);root.dataset.officialPublisher=String(canPublish());
  label('Подключено к NEX');renderChats();syncNotices();
  const id=user.id;let connectedOnce=false;
  personal=personalChats({db:sb,actor:id,valid:()=>g===generation&&unlocked,refresh:repaintPersonal,
   encodeAvatar,postImage,preview,fullDate,jump:async(k,t,mid)=>{
    if(g!==generation)return;
    await openTarget(k+':'+t);if(g===generation&&current({k,t}))await jumpMessage(mid)
   }});
  personal.loadIcons();personal.changed();renderChats();
  loadFolders();
  calls.start(sb,id,async caller=>{
   const known=chats.find(x=>x.person.id===caller);
   return known?.person||(await sb.from('nex_profiles').select('id,display_name,avatar_url').eq('id',caller).maybeSingle()).data
  },()=>recentChats().map(x=>x.person),id=>getPrefs({k:'dm',t:id}).ringtone||0);
  pulse();reviewLogins();releaseTimer=setTimeout(showRelease,1150);
  channel=sb.channel('nex-'+id+'-'+g)
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_saved'},()=>{if(g===generation)personal?.changed()})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_presence_events'},()=>{if(g===generation)presenceChanged()})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_folders'},()=>{if(g===generation)loadFolders()})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_call_events',filter:'actor=eq.'+id},p=>{if(g===generation)calls.receive(p.new)})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_reactions'},()=>{if(g===generation)fetchMarks()})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_thread_prefs'},async()=>{if(g!==generation)return;await loadPrefs();if(thread())loadThread()})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_activity'},p=>{if(g===generation&&p.new?.actor)showAction(p.new)})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_reads'},p=>{if(g!==generation)return;if(p.new.reader===id){clearNotices(p.new.kind+':'+p.new.target);p.new.kind==='room'?refreshRooms():refresh()}else if(thread())loadThread()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'nex_messages'},()=>{if(g===generation)refresh()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'nex_room_messages'},()=>{if(g===generation)refreshRooms()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_messages',filter:'recipient_id=eq.'+id},p=>{if(g===generation){refresh();onIncoming(p.new,'dm')}})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_messages',filter:'sender_id=eq.'+id},()=>{if(g===generation)refresh()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_room_messages'},p=>{if(g===generation){refreshRooms();onIncoming(p.new,'room')}})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_room_members'},()=>{if(g===generation)refreshRooms()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'nex_room_members'},p=>{if(g===generation&&p.new?.is_admin!==p.old?.is_admin)refreshRooms()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'nex_rooms'},p=>{if(g===generation){refreshRooms();if(activeRoom&&p.new?.id===activeRoom.id)roomRules(activeRoom)}})
    .on('postgres_changes',{event:'*',schema:'public',table:'nex_official_posts'},()=>{if(g===generation)refreshOfficialPosts()})
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'nex_messages'},p=>{if(g===generation)forgetMessage(p.old.id,false)})
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'nex_room_messages'},p=>{if(g===generation)forgetMessage(p.old.id,true)})
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'nex_room_members'},()=>{if(g===generation)refreshRooms()})
    .subscribe(status=>{if(g!==generation)return;
      liveReady=status==='SUBSCRIBED';calls.realtime(liveReady);if(status==='SUBSCRIBED'&&connectedOnce){refresh();refreshRooms();refreshOfficialPosts();loadPrefs()}
      if(liveReady){connectedOnce=true;presenceChanged()}
    });
  refresh();refreshRooms();refreshOfficialPosts();
  if(linkPending)await profileLinkOpen();if(!recoveryChecked)recoveryPanel(true);else showPairOrTarget();
 }catch(e){
   if(g!==generation)return;
   modal('Не удалось открыть аккаунт','<p class="form-error">'+esc(errText(e))+'</p><button class="form-primary" data-nex="retry-session">Повторить</button><button class="form-alt" data-nex="route">Сменить подключение</button>'+alt('logout','Выйти'));
 }
}
async function currentSession(){const r=await sb.auth.getSession();if(r.error)throw r.error;return r.data.session}
function hasSessionHint(){try{return !!localStorage.getItem('sb-gngipfezkloewlwmpqer-auth-token')}catch{return false}}
async function boot(){
 try{
  prepareConnection(KEY);
  if(!hasSessionHint()&&!location.hash&&!location.search.includes('code='))welcome();
  const {createClient}=await import('./vendor/supabase-js.js?v=180');
  sb=createClient(URL_BASE,KEY,{global:{fetch:nexFetch},auth:{storageKey:'sb-gngipfezkloewlwmpqer-auth-token',storage:window.localStorage,flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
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
  window.addEventListener('focus',()=>{if(unlocked){pulse();presenceChanged();personal?.loadIcons();personal?.changed();if(thread())personal?.activate(thread())}});
  window.addEventListener('pagehide',()=>{if(unlocked)pulse(false)});
  window.addEventListener('pageshow',async e=>{if(e.persisted&&unlocked){pulse();presenceChanged()}if(e.persisted&&!busy){const current=await currentSession();if(!current||current.user.id!==user?.id||!unlocked)await syncSession(current)}});
  setInterval(()=>{if(unlocked&&!document.hidden){pulse();getOnline()}},10000);
  setInterval(()=>{if(peer&&!document.hidden)checkVisit()},7000);
  setInterval(()=>{if(document.visibilityState==='visible'&&unlocked){refresh();refreshRooms();refreshOfficialPosts()}},14000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&unlocked){refresh();refreshRooms();refreshOfficialPosts()}});
 }catch(e){modal('NEX недоступен','<p class="gate-copy">Не удалось подключиться к сервису. Проверьте интернет и повторите.</p><button class="form-primary" data-nex="retry">Повторить</button>')}
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;

 
 const a=b.dataset.nex;if(!a||busy)return;
 if(!unlocked&&!['signup','login','reset','recover','qr','logout','route','retry','retry-session'].includes(a))return;
 try{
  switch(a){
   case'retry':location.reload();break;
   case'route':switchRoute();await syncSession(await currentSession());break;
   case'retry-session':await syncSession(await currentSession());break;
   case'stickers':if($('#sticker-panel').hidden)openStickers();else closeStickers();break;
   case'pack':openStickers(Number(b.dataset.pack));break;
   case'send-sticker':await sendSticker(Number(b.dataset.pose));break;
   case'account':account();break;
   case'log':await callLog();break;
   case'contacts-control':await contactsControl();break;
   case'services17':services(serviceContext());break;
   case'theme17':themeEditor(marks);break;
   case'channels17':channelDirectory();break;
   case'vault17':vault();break;
   case'check17':security17(sessions,sb);break;
   case'archive17':archive17();break;
   case'local-pin':lockSettings();break;

   case'official-compose':officialEditor();break;
   case'official-edit':officialEditor(b.dataset.id);break;
   case'official-delete':officialDelete(b.dataset.id);break;
   case'official-refresh':await refreshOfficialPosts();break;
   case'chat-photo':if(thread())personal?.edit(thread());break;
   case'peer-info':if(activeRoom)await roomInfo();else if(peer)showProfile(peer);break;
   case'saved':await saved();break;
   case'find':find();break;
   case'close':
    if(issuedCodes)return;
    if(dialog.parentElement===$('.sidebar')&&!enrollment){
     const back=dialog.querySelector('.modal-head button:first-child');
     if(back&&back!==b){back.click();return}
    }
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
   case'logout-other':{const r=await sb.auth.signOut({scope:'others'});if(r.error)throw r.error;reviewLogins();hint('Другие сеансы завершены');break}
   case'notifications':await notifications();break;
   case'test-ring':calls.previewRingtone();break;
   case'test-notification':{const ok=await playTone();hint(!notificationPrefs().sound?'Звук выключен в NEX':ok?'Проверка звука · NEX':'Браузер приостановил звук. Коснитесь экрана и повторите.');break}
   case'push-on':try{await enablePush(callPush,notificationPrefs());pulse();await notifications()}catch(e){error(e.message||'Не удалось включить уведомления.')}break;
   case'push-off':await disablePush(callPush);await notifications();break;
   case'create-group':createRoom('group');break;
   case'group-details':createRoom('group',true);break;
   case'create-channel':createRoom('channel');break;
   case'room':openRoom(rooms.find(r=>r.id===b.dataset.id));break;

   case'pick-status':b.closest('form').elements.status_text.value=ui(b.dataset.value);document.querySelectorAll('.status-picks button').forEach(el=>el.classList.toggle('chosen',el===b));break;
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
 const sendGeneration=generation,sendContext=thread();
 const form=e.target,formId=form.getAttribute("id")||"";if(!formId.startsWith('nex-')&&formId!=='message-form')return;
 e.preventDefault();if(busy)return;
 if(!sb){error('Подключаемся к NEX. Повторите через несколько секунд.');return}
 if(!unlocked&&!['nex-desktop-login','nex-signup','nex-login','nex-reset','nex-recover','nex-new-password','nex-profile','nex-mfa'].includes(formId))return;
 if(formId==='message-form'&&!editing&&!form.optionsToSend?.due){queueText(form);return}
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
  }else if(formId==='nex-feed'){
   const body=d.get('body').trim(),photo=form.photoData||null,story=d.get('story')==='1',clip=story&&form.clip?crypto.randomUUID():null;
   if((story||!body)&&!photo&&!clip){error('Напишите текст или добавьте вложение.');return}
   const owner=user.id,storage=clip?storyBucket():null,path=owner+'/'+clip;
   if(clip){
    const uploaded=await storage.upload(path,form.clip,{upsert:false,contentType:form.clip.type,cacheControl:'0'});
    if(uploaded.error)throw uploaded.error;
    if(!form.isConnected||user?.id!==owner){await storage.remove([path]);return}
   }
   const r=await sb.from('nex_feed').insert({body,photo,story,clip,story_hours:+d.get('hours')||24});
   if(r.error){if(clip&&r.error.code)await storage.remove([path]);throw r.error}
   loadStories();if(form.isConnected)account()
  }else if(formId==='nex-feed-delete'){
   const r=await sb.from('nex_feed').delete().eq('author',user.id).eq('id',d.get('record_id')).select('id,clip').single();
   if(r.error)throw r.error;
   if(r.data.clip)await storyBucket().remove([user.id+'/'+r.data.clip]);
   loadStories();account()
  }else if(formId==='nex-erase'){
   const room=d.get('kind')==='room',id=d.get('record_id');
   const del=sb.from(room?'nex_room_messages':'nex_messages').delete().eq('id',id);
   const res=await (room&&canManage(activeRoom)?del:del.eq('sender_id',user.id)).select('id').maybeSingle();
   if(res.error||!res.data)throw res.error||Error();
   const old=threadRows.get(id)||pin;
   if(old?.media&&old.id===id&&old.sender_id===user.id){
    const path=mediaKey(old,{k:room?'room':'dm'});
    storage().remove([path]).then(r=>{if(r.error)notice('NEX','Сообщение удалено, но не удалось очистить файл.',null,{quiet:true})});
   }
   dialog.close();forgetMessage(id,room);room?refreshRooms():refresh();
  }else if(formId==='nex-official-post'){
   if(!canPublish())throw {code:'42501'};
   const title=String(d.get('title')||'').trim(),body=String(d.get('body')||'').trim(),id=d.get('record_id');const values={title,body};
   if(form.albumDirty)values.photo=form.album[0]||null;
   if(!values.photo&&!(id&&!form.albumDirty&&posts.find(p=>p.id===id)?.photo_version)){error('Добавьте фотографию публикации.');return}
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
   if(r.error&&/invalid/i.test(r.error.code||r.error.message))try{const key='nex.failed17';localStorage.setItem(key,JSON.stringify([Date.now(),...JSON.parse(localStorage.getItem(key)||'[]')].slice(0,30)))}catch{}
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
   const kind=d.get('kind'),title=String(d.get('title')).trim();if(!title){error('Введите название.');return}
   if(!['group','channel'].includes(kind))return;
   if(kind==='group'&&form.dataset.step!=='people'){chooseGroupMembers(title,form.avatarData);return}
   if(kind==='group'&&d.get('usernames')?.trim()){error('Выберите человека из результатов поиска или очистите строку.');return}
   const ids=await resolveMembers(d.get('usernames'));
   const r=await sb.from('nex_rooms').insert({kind,title,description:'',avatar_url:form.avatarData||''}).select().single();if(r.error)throw r.error;
   rooms.unshift(r.data);
   try{await addMembers(r.data,ids)}catch(e){openRoom(r.data);notice('Группа создана','Не удалось добавить всех участников. Добавьте их в информации о чате.',()=>roomInfo(),{quiet:true});refreshRooms();return}
   pickedMembers.clear();roomDraft=null;openRoom(r.data);refreshRooms();
  }else if(formId==='nex-room-invite'){
   if(!canManage(activeRoom))return;const ids=await resolveMembers(d.get('usernames'));if(!ids.length){error('Выберите хотя бы одного пользователя.');return}await addMembers(activeRoom,ids);pickedMembers.clear();roomDraft=null;refreshRooms();await roomInfo();
  }else if(formId==='nex-reset'){
   const r=await sb.auth.resetPasswordForEmail(String(d.get('email')).trim(),{redirectTo:REDIRECT});if(r.error)throw r.error;
   modal('Проверьте почту','<p class="auth-note">Если аккаунт существует, придёт ссылка для восстановления пароля.</p>'+alt('login','Ко входу'));
  }else if(formId==='nex-new-password'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   const code=String(d.get('code')).replace(/[-\s]/g,'');
   if(!/^[a-f0-9]{32}$/i.test(code)){error('Введите полный код восстановления из 32 символов.');return}
   if(new TextEncoder().encode(d.get('password')).length>72){error('Пароль должен занимать до 72 байт.');return}
   await callSecurity('change_password',{username:profile.username,code,password:d.get('password')});
   recovering=false;await sb.auth.signOut({scope:'local'});await syncSession(null);auth('login');hint('Пароль изменён. Войдите заново.');
  }else if(formId==='nex-profile'){
   if(!user)return;
   const values={display_name:String(d.get('display_name')).trim(),username:normalize(d.get('username')),bio:String(d.get('bio')||'').trim(),status_text:String(d.get('status_text')||'').trim(),profile_color:form.dataset.color,city:d.get('city').trim(),occupation:d.get('occupation').trim(),website:d.get('website').trim()};
   if(form.coverData!==undefined)values.cover=form.coverData;
   if(d.has('remove_avatar'))values.avatar_url='';else if(form.avatarData)values.avatar_url=form.avatarData;
   if(values.website){
    try{const u=new URL(values.website);if(u.protocol!=='https:'||u.username||u.password)throw Error()}catch{error('Укажите ссылку, начинающуюся с https://');return}
   }
   const number_text=String(d.get('contact')||'').replace(/[ ()-]/g,''),visible=d.has('show_phone');
   if((visible||number_text)&&!/^\+[1-9][0-9]{7,14}$/.test(number_text)){error('Введите номер с кодом страны, начиная с +');return}
   if(!validName(values.username)||!values.display_name){error('Укажите имя и допустимый уникальный @ID.');return}
   const r=profile?await sb.rpc('nex_save_profile',{
    details:values,contact_number:d.has('contact')?number_text:null,show_contact:visible
   }):await sb.from('nex_profiles').insert(values);
   if(r.error)throw r.error;
   if(values.avatar_url&&form.fullAvatar&&sendGeneration===generation){
    // The full-size copy is visible only while its thumbnail matches the profile.
    const actor=user.id;
    const existing=await sb.from('nex_profile_photos').select('thumb').eq('actor',actor).maybeSingle();
    if(existing.data?.thumb!==values.avatar_url&&sendGeneration===generation){
     const result=await sb.from('nex_profile_photos').insert({actor,thumb:values.avatar_url,photo:form.fullAvatar});
     if(result.error)hint('Сохранилась только миниатюра. Загрузите фото ещё раз.')
    }
   }
   if(sendGeneration!==generation)return;
   if(profile&&unlocked){
    Object.assign(profile,values);root.dataset.profileName=profile.display_name;root.dataset.profileId='@'+profile.username;root.dataset.profileAvatar=safeAvatar(profile);root.dataset.profileColor=avatarColor(profile);$('#account-btn').innerHTML=avatar(profile)+'<span>'+esc('@'+profile.username)+'</span>'+verified(profile);loadStories();
    const setting=$('#settings-panel .settings-person');
    if(setting){
     const pic=setting.querySelector('.settings-avatar');
     setProfileColor(pic,avatarColor(profile));pic.innerHTML=avatarInner(profile);
     setting.querySelector('strong').innerHTML=esc(profile.display_name)+verified(profile);
     setting.querySelector('small').textContent='@'+profile.username
    }
    account();
   }else await syncSession(await currentSession());
  }else if(formId==='nex-mfa'||formId==='nex-enroll'){
   const factorId=formId==='nex-enroll'?enrollment?.id:(d.get('factor')||mfaFactor);
   if(!factorId)return;const code=String(d.get('code')).trim();if(!/^\d{6}$/.test(code)){error('Введите 6 цифр.');return}
   const r=await sb.auth.mfa.challengeAndVerify({factorId,code});if(r.error)throw r.error;
   const wasEnrollment=formId==='nex-enroll';enrollment=null;
   await syncSession(await currentSession());if(wasEnrollment&&unlocked)await security();
  }else if(formId==='message-form'){
   const p=peer,u=user,room=activeRoom,body=$('#message-body').value.trim();if((!p&&!room)||!u||!profile||!body)return;signal(null);
   const c=thread(),opt=form.optionsToSend||{};form.optionsToSend=null;
   if(editing){
    const currentEdit=editing,m=currentEdit.record;
    const r=await sb.from(msgTable(c)).update(m.hidden_body?{hidden_body:body}:{body}).eq('id',m.id).eq('sender_id',u.id).select('id').single();
    if(r.error)throw r.error;
    if(current(c)&&editing===currentEdit){setReply(null);await loadThread();hint('Изменения сохранены')}
    room?refreshRooms():refresh();return
   }
   const msg={id:crypto.randomUUID(),body,reply_id:replyTo?.id||null,[room?'room_id':'recipient_id']:c.t};
   const r=await transmit(c,msg,opt);if(r.error)throw r.error;
   if(generation!==sendGeneration)return;
   const key=prefKey(c.k,c.t);
   if(drafts.get(key)?.trim()===body)drafts.delete(key);
   if(current(c)&&user?.id===u.id){
    if($('#message-body').value.trim()===body)$('#message-body').value='';
    setReply(null);$('#message-status').textContent='';
    if(!opt.due)await loadThread('latest')
   }
   room?refreshRooms():refresh();
  }
 }catch(e){if(formId==='message-form'){
  if(sendGeneration===generation&&current(sendContext))hint(errText(e))
 }else error(errText(e))}
 finally{busy=false;if(btn)btn.disabled=false}
});
$('#chat-search').addEventListener('input',()=>{if(unlocked){searchPeople();renderChats()}});
dialog.addEventListener('click',e=>{if(e.target===dialog&&dialog.parentElement===document.body&&!enrollment&&!issuedCodes)dialog.close()});
dialog.addEventListener('cancel',e=>{if(enrollment||issuedCodes)e.preventDefault()});
dialog.addEventListener('close',()=>{if(!dialog.open){clearStory();stopScanner();$('#account-content').textContent='';if(dialog.parentElement!==document.body)document.body.append(dialog)}});
window.addEventListener('popstate',()=>{if((peer||activeRoom||root.classList.contains('saved-mode'))&&location.hash!=='#dm')closePeer()});
$('#message-body').addEventListener('keydown',e=>{if(editing&&e.key==='Escape'){setReply(null);return}if(flow.enter&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();$('#message-form').requestSubmit()}});
document.addEventListener('change',e=>{const name=e.target.dataset.notification;if(!name)return;const prefs=notificationPrefs();prefs[name]=e.target.checked;saveNotificationPrefs(prefs);if(name==='preview')syncPushPrefs(callPush,prefs).catch(()=>{})});
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='nex-open'&&typeof e.data.target==='string'){if(unlocked&&e.data.reply&&!locked()&&/^(room|dm):[0-9a-f-]{36}$/i.test(e.data.target)){const [k,t]=e.data.target.split(':');quickReply({k,t})}else if(unlocked)openTarget(e.data.target);else pendingTarget=e.data.target}});
document.addEventListener('change',async e=>{
 if(e.target.name==='remove_photo'&&$('#post-preview'))$('#post-preview').hidden=e.target.checked||!$('#post-preview').src;
});
// An outbox row belongs to its sender. Only the server may release it.
async function transmit(c,msg,opt={}){
 if(opt.silent)msg.silent=true;
 if(opt.hidden){msg.hidden_body=msg.body;msg.body='Скрытое сообщение'}
 if(opt.due)msg.due=opt.due;
 const r=await sb.from(opt.due?'nex_outbox':msgTable(c)).insert(msg);
 if(opt.due&&!r.error&&current(c)){hint('Отправка запланирована на '+fullDate(opt.due));readQueue()}
 return r
}
const fullDate=value=>new Date(value).toLocaleString(locale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const sendForm=$('#message-form');
const sendButton=sendForm.querySelector('.send-btn');
// Keep the keyboard and viewport in place on a normal send. Do not steal focus on keyboard navigation.
for(const type of ['pointerdown','mousedown'])sendButton.addEventListener(type,event=>{
 if(event.button===0&&document.activeElement===$('#message-body'))event.preventDefault()
});
attachMenu(sendButton,opt=>{
 if(busy||!thread()||!$('#message-body').value.trim())return;
 sendForm.optionsToSend=opt;sendForm.requestSubmit();sendForm.optionsToSend=null
});
let queueSeq=0;
async function readQueue(){
 const c=thread(),bar=$('#pending-send'),seq=++queueSeq;
 if(!c||!unlocked)return;
 const q=await sb.from('nex_outbox').select('id,due,failed,body,media').eq(c.k==='room'?'room_id':'recipient_id',c.t).order('due');
 if(seq!==queueSeq||!current(c)||q.error)return;
 const rows=q.data||[];
 bar.hidden=!rows.length;
 const paint=list=>{
  if(!rows.length){list.closest('dialog').close();return}
  list.replaceChildren();
  for(const row of rows){
   const el=document.createElement('div');
   el.innerHTML='<span><strong>'+esc(fullDate(row.due))+(row.failed?' · Не отправлено':'')+'</strong><small>'+esc(preview(row))+'</small></span><button aria-label="Отменить отправку">'+line('bin')+'</button>';
   el.querySelector('button').onclick=async e=>{
    e.currentTarget.disabled=true;
    const r=await sb.from('nex_outbox').delete().eq('id',row.id).select('id').maybeSingle();
    if(r.error){hint('Не удалось отменить отправку');readQueue();return}
    if(r.data&&row.media)await storage().remove([mediaKey({...row,sender_id:user.id},c)]);
    hint(r.data?'Отправка отменена':'Сообщение уже отправлено');readQueue()
   };list.append(el)
  }
 };
 if(rows.length){
  bar.innerHTML=line('clock')+'<span>Отложенные · '+rows.length+'</span><small>'+(rows.some(m=>m.failed)?'Ошибка отправки':esc(fullDate(rows[0].due)))+'</small>';
  bar.onclick=()=>paint(popup('Отложенные','<div id="outbox-list"></div>').querySelector('#outbox-list'))
 }
 if($('#outbox-list'))paint($('#outbox-list'))
}
setInterval(()=>{if(!document.hidden&&!$('#pending-send').hidden)readQueue()},5500);

// Read older pages only on demand. A local deletion boundary applies to searches and galleries too.
async function historyPages(c,el,show){
 const result=[],cleared=getPrefs(c).cleared;
 try{
  while(current(c)&&el.isConnected&&unlocked){
   const query=(edge,asc)=>historyQuery(sb,user.id,c,cleared,edge,asc);
   const {rows,more}=await pageFrom(query,result.at(-1),false);
   if(!el.isConnected||!current(c)||cleared!==getPrefs(c).cleared)return;
   await loadOpens(rows);if(!current(c)||!el.isConnected)return;
   result.push(...rows.reverse());
   show(result,!more);if(!more)break
  }
 }catch{if(el.isConnected)el.textContent='Не удалось загрузить историю. Откройте раздел ещё раз.'}
}
const canSee=m=>!m.hidden_body||revealed.has(m.id);
const searchText=m=>!canSee(m)?'':m.hidden_body||m.body;
function markText(el,q){
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())if(!walker.currentNode.parentNode.closest('button,time,.reactions'))nodes.push(walker.currentNode);
 for(const node of nodes){
  const t=document.createElement('template');t.innerHTML=highlighted(node.nodeValue,q);
  if(t.content.querySelector('mark'))node.replaceWith(t.content)
 }
}
function findInThread(){
 const c=thread();if(!c)return;
 const d=popup('Поиск в переписке','<input type="search" class="pulse-search" placeholder="Текст сообщения или подпись" aria-label="Поиск сообщения"><small class="found-count"></small><div class="history-results"></div>');
 const input=d.querySelector('input'),out=d.querySelector('.history-results');
 let all=[],done=false;
 function draw(){
  const q=input.value.trim(),hits=q?all.filter(m=>searchText(m).toLowerCase().includes(q.toLowerCase())):[];
  d.querySelector('small').textContent=(q?'Найдено · '+hits.length:'Введите текст')+(done?'':' · загружаем историю…');
  out.replaceChildren();
  for(const m of hits){
   const b=document.createElement('button');b.innerHTML='<small>'+esc(fullDate(m.created_at))+'</small><span>'+highlighted(searchText(m),q)+'</span>';
   b.onclick=async()=>{
    d.close();if(current(c))await jumpMessage(m.id,q)
   };out.append(b)
  }
 }
 input.oninput=draw;input.focus({preventScroll:true});draw();
 historyPages(c,out,(data,complete)=>{all=data;done=complete;draw()})
}
$('#thread-find').onclick=findInThread;
const sections={photo:'Фото',voice:'Голосовые',round:'Кружки',file:'Файлы',phone:'Номера'};
function sharedPanel(members=''){
 return '<section class="shared-panel"><div class="shared-tabs">'+(members?'<button data-tab="members" class="active">Участники</button>':'')+Object.entries(sections).map(([k,label])=>'<button type="button" data-tab="'+k+'">'+label+'</button>').join('')+'</div><div class="roster">'+members+'</div><div class="shared-items" hidden></div></section>'
}
function wireShared(c){
 const panel=$('.shared-panel');if(!panel)return;
 const roster=panel.querySelector('.roster'),body=panel.querySelector('.shared-items');
 let data,done,mode,revision=0,observer;
 async function render(){
  const rev=++revision;
  observer?.disconnect();
  if(!current(c)||!body.isConnected||mode==='members')return;
  body.className='shared-items tab-'+mode;
  body.replaceChildren();
  if(mode==='phone'){
   const numbers=new Map(),actors=new Set(c.k==='dm'?[user.id,c.t]:[]);
   for(const m of data){
    if(!canSee(m))continue;
    const handle=sharedUsername(m.body);if(handle)actors.add('@'+handle);
    if(!m.media||m.media==='photo')for(const v of searchText(m).match(/\+?\d(?:[ ()-]?\d){8,14}(?!\d)/g)||[])numbers.set(v.replace(/\D/g,''),[v,'Из переписки'])
   }
   const handles=[...actors].filter(x=>x.startsWith('@')).map(x=>x.slice(1));
   if(handles.length){
    const cards=await sb.from('nex_profiles').select('id').in('username',handles.slice(0,100));
    for(const p of cards.data||[])actors.add(p.id)
   }
   const ids=[...actors].filter(x=>!x.startsWith('@'));
   const contacts=ids.length?await sb.from('nex_card_numbers').select('actor,number_text,visible').eq('visible',true).in('actor',ids):{};
   if(rev!==revision||!body.isConnected)return;
   for(const p of contacts.data||[])if(p.visible&&p.number_text)numbers.set(p.number_text.replace(/\D/g,''),[p.number_text,p.actor===user.id?'Ваш номер':p.actor===peer?.id?peer.display_name:'Из карточки контакта']);
   for(const [num,[value,label]] of numbers)if(num.length>=9&&num.length<=15)body.insertAdjacentHTML('beforeend','<a href="tel:'+(value.startsWith('+')?'+':'')+num+'">'+esc(value)+'<small>'+esc(label)+'</small></a>')
  }else{
   const records=data.filter(x=>x.media===mode);
   if(mode!=='file'){
    observer=new IntersectionObserver((entries,io)=>{
     for(const entry of entries){
      if(!entry.target.isConnected||rev!==revision){io.unobserve(entry.target);continue}
      if(entry.isIntersecting){io.unobserve(entry.target);entry.target.fetchPhoto()}
     }
    });
    const io=observer;
    const cleanup=new MutationObserver(()=>{if(!panel.isConnected||!dialog.open){io.disconnect();cleanup.disconnect()}});
    cleanup.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
   }
   for(const m of records){
    const card=document.createElement('div');card.className='shared-card';body.append(card);
    const open=async()=>{
     if(mode==='file'){downloadFile(m);return}
     card.innerHTML='<small>Загрузка…</small>';
     try{
      const url=await fetchFile(m,c);if(!card.isConnected||rev!==revision)return;
      if(mode==='photo'){
       card.innerHTML='<button aria-label="Открыть фото"><img alt="Фото" src="'+url+'"></button>';
       card.querySelector('button').onclick=()=>lightbox([url],0,photoCaption(m))
      }else{
       const slot=document.createElement('div'),date=document.createElement('small');date.textContent=fullDate(m.created_at);
       slot.className='shared-player';card.replaceChildren(slot,date);
       const media=document.createElement(mode==='round'?'video':'audio');media.src=url;
       if(mode==='round')roundPlayer(slot,media);else voicePlayer(slot,media,m);
       addTranscript(slot,media,m)
      }
     }catch{card.innerHTML='<small>Вложение недоступно</small>'}
    };
    card.innerHTML='<button class="load-shared">'+(!canSee(m)?line('eye')+' Скрыто':mode==='file'?esc(m.body):'<span class="loading-media" aria-label="Загрузка"></span>')+'<small>'+esc(fullDate(m.created_at))+'</small></button>';
    card.firstElementChild.onclick=()=>{if(m.hidden_body)rememberOpen(m.id);open()};
    if(mode!=='file'&&canSee(m)){
     card.fetchPhoto=open;observer.observe(card)
    }
   }
  }
  if(!body.children.length)body.innerHTML='<p class="auth-note">'+(done?'Здесь пока ничего нет':'Загружаем…')+'</p>'
 }
 panel.querySelector('.shared-tabs').onclick=e=>{
  const btn=e.target.closest('button');if(!btn||!current(c))return;
  mode=btn.dataset.tab;
  panel.querySelectorAll('button[data-tab]').forEach(x=>x.classList.toggle('active',x===btn));
  roster.hidden=mode!=='members';body.hidden=!roster.hidden;
  for(const el of panel.querySelectorAll('audio,video'))el.pause();
  if(!roster.hidden){revision++;observer?.disconnect();body.replaceChildren()}
  renewMotion(roster.hidden?body:roster);
  if(!data){data=[];historyPages(c,body,(rows,complete)=>{data=rows;done=complete;if(complete)render()})}
  render()
 }
}

let storySeq=0,barStories=[];
const storySeen=new Set(),pendingReads=new Set(),writingReads=new Set();
function resetStories(){
 storySeq++;barStories=[];storySeen.clear();pendingReads.clear();writingReads.clear()
}
function styleStory(button){
 const items=barStories.filter(x=>x.author===button.dataset.author).reverse();
 if(!items.length)return;
 const seen=items.filter(x=>storySeen.has(x.id)).length,done=seen===items.length;
 button.classList.toggle('viewed',done);
 button.dataset.seen=String(seen);
 const label=button.lastElementChild.textContent;
 button.ariaLabel=label+' · '+(done?'Просмотрено':'Новых историй '+(items.length-seen));
 const step=360/items.length,gap=items.length>1?Math.min(5,step*.12):0;
 const arcs=items.map((x,i)=>{
  const start=i*step,end=start+step;
  const color=storySeen.has(x.id)?'var(--story-read)':'var(--accent)';
  return color+' '+start+'deg '+(end-gap)+'deg, transparent '+(end-gap)+'deg '+end+'deg'
 });
 button.style.setProperty('--story-arcs','conic-gradient('+arcs.join(',')+')')
}
function refreshRings(){
 const bar=$('#stories-bar');
 for(const button of bar.querySelectorAll('button.ring'))styleStory(button);
 const order=new Map(barStories.map((x,i)=>[x.author,i]).reverse());
 const contacts=[...bar.children].slice(1);
 const bySeen=node=>Number(node.firstElementChild?.classList.contains('viewed'));
 const sorted=contacts.slice().sort((a,b)=>bySeen(a)-bySeen(b)||(order.get(a.firstElementChild.dataset.author)??0)-(order.get(b.firstElementChild.dataset.author)??0));
 if(sorted.some((node,i)=>node!==contacts[i])){
  const pos=bar.scrollLeft;
  for(const node of sorted)bar.append(node);
  bar.scrollLeft=pos
 }
 for(const tile of document.querySelectorAll('.story-tile[data-story]'))tile.classList.toggle('viewed',storySeen.has(tile.dataset.story))
}
async function saveStoryRead(id){
 if(!unlocked||!user||writingReads.has(id))return;
 writingReads.add(id);
 const g=generation;
 try{
  const {error}=await sb.from('nex_story_reads').insert({story_id:id});
  if(g===generation&&(!error||error.code==='23505'))pendingReads.delete(id)
 }catch{}finally{if(g===generation)writingReads.delete(id)}
}
function markStorySeen(x){
 if(!unlocked||!user||storySeen.has(x.id))return;
 storySeen.add(x.id);pendingReads.add(x.id);
 refreshRings();saveStoryRead(x.id)
}
async function syncStoryReads(g){
 try{
  const {data,error}=await sb.from('nex_story_reads').select('story_id').order('seen_at',{ascending:false}).limit(1000);
  if(g!==generation||!unlocked||error)return;
  for(const x of data){storySeen.add(x.story_id);pendingReads.delete(x.story_id)}
  refreshRings()
 }catch{}
}
async function loadStories(){
 if(!unlocked||!profile||document.hidden)return;
 const bar=$('#stories-bar'),seq=++storySeq,g=generation;
 syncStoryReads(g);
 if(!bar.children.length){
  bar.innerHTML='<div class="story-person"><button data-author="'+profile.id+'">'+avatar(profile)+'<span>Моя история</span></button><button id="new-story" aria-label="Добавить историю">'+line('plus')+'</button></div>';
  bar.onclick=()=>{shownProfile=profile;composeFeed(true)}
 }
 const list=await sb.from('nex_feed').select('id,author,body,story,created_at,has_photo,clip,story_hours').eq('story',true).gt('created_at',new Date(Date.now()-172800000).toISOString()).order('created_at',{ascending:false}).limit(300);
 if(g!==generation||seq!==storySeq||list.error)return;
 const live=list.data.filter(x=>x.story&&(Date.now()-Date.parse(x.created_at)<(x.story_hours||24)*3600000||x.archived));
 const ids=[...new Set(live.map(x=>x.author))].filter(id=>id!==user.id).slice(0,60);
 const authors=ids.length?await sb.from('nex_profiles').select(columns).in('id',ids):{data:[]};
 if(g!==generation||seq!==storySeq||!unlocked)return;
 if(authors.error)return;
 barStories=live;
 const currentIds=new Set(live.map(x=>x.id));
 for(const id of storySeen)if(!currentIds.has(id)&&!pendingReads.has(id)&&!feedRows.some(x=>x.id===id))storySeen.delete(id);
 for(const id of pendingReads){if(live.some(x=>x.id===id))saveStoryRead(id);else pendingReads.delete(id)}
 const people=new Map((authors.data||[]).map(p=>[p.id,p]));
 const html=[profile,...ids.map(id=>people.get(id)).filter(Boolean)].map(p=>{
  const own=p.id===user.id,available=live.some(x=>x.author===p.id);
  return '<div class="story-person"><button data-author="'+p.id+'" class="'+(available?'ring':'')+'">'+avatar(p)+'<span>'+(own?'Моя история':esc(p.display_name))+'</span></button>'+(own?'<button id="new-story" aria-label="Добавить историю">'+line('plus')+'</button>':'')+'</div>'
 }).join('');
 if(bar.template!==html||!bar.querySelector('[data-author]')){
  const left=bar.scrollLeft;bar.innerHTML=html;bar.template=html;bar.scrollLeft=left
 }
 refreshRings();
 bar.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const id=b.dataset.author||user.id;
  const items=live.filter(x=>x.author===id&&(Date.now()-Date.parse(x.created_at)<(x.story_hours||24)*3600000||x.archived)).reverse();
  if(id===user.id&&(b.id==='new-story'||!items.length)){shownProfile=profile;composeFeed(true);return}
  if(!items.length)return;
  shownProfile=id===user.id?profile:people.get(id);feedRows=items;storyView((items.find(x=>!storySeen.has(x.id))||items[0]).id)
 }
}
setInterval(loadStories,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&unlocked){loadStories();readQueue()}});
function showCover(el,value){
 if(!el)return;
 const src=safeAvatar({avatar_url:value});
 el.classList.toggle('has-cover',!!src);
 if(src)el.style.setProperty('--profile-cover','url("'+src+'")');else el.style.removeProperty('--profile-cover')
}
async function loadCover(p,el){
 if(!p||!el)return;
 const r=await sb.from('nex_profiles').select('cover').eq('id',p.id).maybeSingle();
 if(!el.isConnected||el.closest('form')?.coverData!==undefined)return;
 showCover(el,r.data?.cover)
}
document.addEventListener('click',e=>{
 if(e.target.matches('.profile-avatar img')){
  const img=e.target,thumb=img.src,editing=img.closest('form'),owner=editing?user:shownProfile;
  const viewer=lightbox([editing?.fullAvatar||thumb]);
  if(owner&&!editing?.fullAvatar)sb.from('nex_profile_photos').select('photo,thumb').eq('actor',owner.id).maybeSingle().then(({data})=>{
   if(viewer?.open&&img.isConnected&&img.src===thumb&&data?.thumb===thumb&&safeAvatar({avatar_url:data.photo}))viewer.querySelector('img').src=data.photo
  })
 }
 if(e.target.closest('[data-clear-cover]')){
  const form=$('#nex-profile');form.coverData='';showCover(form.querySelector('.profile-editor'),'')
 }
});
async function postImages(id,version){
 const r=await sb.from('nex_official_posts').select('photo').eq('id',id).eq('photo_version',version).maybeSingle();
 if(!r.data||r.error)throw Error('album');
 return [r.data.photo].filter(x=>safeAvatar({avatar_url:x}))
}
$('#posts').addEventListener('click',async e=>{
 const b=e.target.closest('[data-album]');if(!b||!unlocked)return;
 b.disabled=true;
 try{
  const pictures=await postImages(b.dataset.album,b.querySelector('img').dataset.photo);
  if(b.isConnected&&unlocked)lightbox(pictures)
 }catch{hint('Не удалось загрузить фотографии')}finally{b.disabled=false}
});
function previewAlbum(form){
 const box=form.querySelector('.album-preview');
 box.innerHTML=form.album.map((src,i)=>'<div><img src="'+src+'" alt="Фото '+(i+1)+'"><button type="button" aria-label="Убрать фото" data-remove="'+i+'">'+line('close')+'</button></div>').join('');
 box.onclick=e=>{
  const button=e.target.closest('button');
  if(button){form.album.splice(Number(button.dataset.remove),1);form.albumDirty=true;previewAlbum(form)}
  else if(e.target.tagName==='IMG')lightbox(form.album,form.album.indexOf(e.target.src))
 };
 const btn=form.querySelector('[data-photo-for=official]');
 btn.disabled=false;btn.innerHTML=sym('image')+(form.album.length?' Заменить фото':' Добавить фото')
}
async function albumEditor(post){
 const form=$('#nex-official-post');form.album=[];
 if(post?.photo_version){
  const button=form.querySelector('[data-photo-for=official]');button.disabled=true;
  try{form.album=await postImages(post.id,post.photo_version)}
  catch{error('Не удалось загрузить фото. Можно изменить текст отдельно.');return}
 }
 previewAlbum(form)
}


modeIcon();
async function plus(op,x={}){
 const {data,error}=await sb.rpc(['near','drive','watch'].includes(op)?'nex_services':'nex_plus',{op,x});if(error)throw error;return data
}
const safePreview=m=>preview(m)?.replace(/\|\|[\s\S]+?\|\|/g,'•••');
const failure=e=>hint(errText(e));
let readObserver,readTimer,readPending=new Map(),lastTouch;
const readSaved=new Set();
document.addEventListener('visibilitychange',()=>{if(thread()&&unlocked&&!document.hidden)observeRead(thread())});
document.addEventListener('close',()=>{if(thread()&&unlocked&&watching(thread()))observeRead(thread())},true);
function observeRead(c){
 readObserver?.disconnect();
 if(!window.IntersectionObserver||!c)return;
 const ids=[...threadRows.keys()],channel=activeRoom?.kind==='channel';
 const counts=()=>{if(channel&&current(c))plus('counts',{...c,ids}).then(data=>{
  if(!data||!current(c))return;
  for(const row of listBox.querySelectorAll('[data-message]'))row.querySelector('time')?.setAttribute('data-views','◉ '+(Number(data[row.dataset.message])||0))
 }).catch(()=>{})};
 counts();
 const flush=()=>{
  const keys=[...readPending.values()];readPending.clear();
  for(let i=0;i<keys.length;i+=150){
   const batch=keys.slice(i,i+150);
   for(const t of new Set(batch.map(q=>q.c.t))){
    const items=batch.filter(q=>q.c.t===t),filtered=items.map(q=>q.id),g=generation;
    plus('read',{...items[0].c,ids:filtered}).then(()=>{if(g===generation){for(const id of filtered)readSaved.add(id);if(readSaved.size>5000)readSaved.clear();counts()}}).catch(()=>{})
   }
  }
 };
 readObserver=new IntersectionObserver(entries=>{
  if(!watching(c)||locked())return;
  for(const a of entries)if(a.isIntersecting&&(a.intersectionRatio>.08||a.intersectionRect.height>60)){
   const id=a.target.dataset.message;if(!threadRows.has(id)||readSaved.has(id))continue;
   readPending.set(id,{c,id});readObserver.unobserve(a.target)
  }
  clearTimeout(readTimer);readTimer=setTimeout(flush,280)
 },{root:$('#private-scroll'),threshold:[0,.1,.4]});
 for(const node of listBox.querySelectorAll('.private-msg[data-message]:not(.out)'))readObserver.observe(node)
}
function showPeople(title,rows){
 if(!Array.isArray(rows))return;
 popup(title+' · '+rows.length,'<div class="nx-fields">'+(rows.map(r=>'<p>'+esc(r.name)+' · '+esc(new Date(r.stamp).toLocaleString('ru-RU'))+'</p>').join('')||'<p>Отметок пока нет</p>')+'</div>')
}
function receipts(m){plus('receipts',{...thread(),id:m.id}).then(a=>showPeople('Прочитали',a)).catch(failure)}
async function syncNotices(){
 if(!unlocked||!user||document.hidden)return;
 try{
  const actor=user.id,reg=await navigator.serviceWorker?.getRegistration?.();
  const notes=(await reg?.getNotifications?.())?.filter(n=>/^(room|dm):[0-9a-f-]{36}$/i.test(n.data?.target||''))||[];
  if(!notes.length)return;
  const {data}=await sb.from('nex_reads').select('kind,target,seen').eq('reader',actor).in('target',notes.map(n=>n.data.target.split(':')[1]));
  if(!data||actor!==user?.id)return;
  for(const n of notes)if(data.some(row=>row.kind+':'+row.target===n.data.target&&Date.parse(row.seen)>=n.timestamp))n.close()
 }catch{}
}
document.addEventListener('visibilitychange',syncNotices);
function clearNotices(target){
 const el=$('#nex-notice');if(el?.dataset.target===target)el.hidden=true;
 navigator.serviceWorker?.getRegistration?.().then(r=>r?.getNotifications?.()).then(a=>a?.forEach(n=>{if(n.data?.target===target)n.close()})).catch(()=>{})
}
async function sendDirect(c,body){
 if(!unlocked||locked()||hiddenChat(user?.id,c.t)||!body.trim())throw Error();
 const r=await transmit(c,{id:crypto.randomUUID(),body:body.trim(),[c.k==='dm'?'recipient_id':'room_id']:c.t});
 if(r.error)throw r.error;if(current(c))loadThread('latest');return true
}
function quickReply(c,name='Ответить'){
 const d=popup(name,'<form class="nx-fields"><textarea class="pulse-search" required maxlength="4000" placeholder="Ответить…" autofocus></textarea><button class="form-primary">Отправить</button></form>');
 d.onsubmit=async e=>{e.preventDefault();e.submitter.disabled=true;try{await sendDirect(c,d.querySelector('textarea').value);d.close();clearNotices(c.k+':'+c.t)}catch(err){failure(err);e.submitter.disabled=false}}
}
async function sendOnce(file,c){
 try{const photo=await postImage(file,1450000);if(!current(c)||locked())return;await plus('once',{...c,photo});if(current(c))loadThread('latest')}
 catch(e){failure(e)}
}
function replacePicture(m,c){
 selectMedia('image',async file=>{
  if(!current(c))return;
  const key=crypto.randomUUID(),path=mediaKey({...m,attachment:key},c);
  try{
   const blob=await (await fetch(await postImage(file,1450000))).blob();
   if(!current(c))return;
   const up=await storage().upload(path,blob,{contentType:'image/jpeg'});if(up.error)throw up.error;
   await plus('replace',{...c,id:m.id,key});
   if(current(c))loadThread();
   await storage().remove([mediaKey(m,c)])
  }catch(e){failure(e)}
 })
}
function gallery(m,src){
 const c=thread();
 const dlg=album(m,src,item=>fetchFile(item,c),item=>photoCaption(item));
 const update=rows=>dlg.setItems(rows.filter(a=>a.media==='photo'&&canSee(a)).reverse());
 update([...threadRows.values()].reverse());historyPages(c,dlg,update)
}
listBox.addEventListener('click',async e=>{
 const m=targetRow(e);if(!m||menuId)return;
 if(e.target.closest('[data-once]')){
  const b=e.target;b.disabled=true;const c=thread();
  try{
   const src=await plus('open',{...c,id:m.id});
   if(!current(c)||locked()||document.hidden)return;
   b.textContent='Просмотрено';
   if(!safeAvatar({avatar_url:src}))return hint('Это фото уже открывали');
   const d=lightbox([src]);const clear=()=>{if(document.hidden||locked())d.close()};
   document.addEventListener('visibilitychange',clear);window.addEventListener('nex:locked',clear);
   d.addEventListener('close',()=>{document.removeEventListener('visibilitychange',clear);window.removeEventListener('nex:locked',clear)})
  }catch(err){b.disabled=false;failure(err)}
  return
 }
 const stamp=e.target.closest('[data-second]');
 if(stamp&&m.reply_id){
  await jumpMessage(m.reply_id);
  let tries=0;const timer=setInterval(()=>{const a=listBox.querySelector('[data-message="'+m.reply_id+'"] audio');
   if(a){clearInterval(timer);a.currentTime=+stamp.dataset.second;a.play().catch(()=>hint('Нажмите воспроизведение'))}
   else if(++tries>=35)clearInterval(timer)
  },100);return
 }
 if(e.target.closest('button,a,input,video,audio,textarea,.media-slot'))return;
 if(e.target.closest('time')&&(m.sender_id===user.id||activeRoom?.kind==='group'))return receipts(m);
 const now=performance.now();
 if(lastTouch?.id===m.id&&now-lastTouch.now<350){lastTouch=null;getSelection()?.removeAllRanges();const key=localStorage.getItem('nex.reaction');react(m,marks.includes(key)?key:marks[0])}
 else lastTouch={id:m.id,now}
});
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-rename]')?.dataset.rename;
 if(id){const name=prompt('Имя устройства',sessions.find(s=>s.sid===id)?.nickname||'');if(name!==null)plus('nickname',{id,name:name.trim()}).then(()=>reviewLogins()).catch(failure)}
 const av=e.target.closest('.real-chat .person-avatar,.real-chat .presence-wrap');
 if(av&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const a=av.getBoundingClientRect();
  requestAnimationFrame(()=>{const dest=$('#peer-avatar'),b=dest.getBoundingClientRect();if(b.width)dest.animate([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px) scale(1.3)'},{transform:'none'}],{duration:280,easing:'ease-out'})})
 }
},true);
async function roomRules(room){
 const r=await plus('info',{t:room.id}).catch(()=>null);
 if(!r?.id||activeRoom?.id!==r.id)return;
 $('#nx-welcome')?.remove();
 const must=r.rules&&!r.accepted&&r.owner_id!==user.id;
 const tag='nex.welcome.'+user.id+'.'+r.id;
 const quiet=Date.parse(r.quiet_until)>Date.now();
 if(quiet)setTimeout(()=>{if(activeRoom?.id===r.id)roomRules(activeRoom)},Math.min(2147483000,Date.parse(r.quiet_until)-Date.now()+500));
 if(!must&&!quiet&&(!r.welcome||localStorage.getItem(tag)===r.welcome))return;
 const el=document.createElement('button');el.id='nx-welcome';
 el.textContent=quiet?'Нельзя писать до '+fullDate(r.quiet_until):must?'Ознакомьтесь с правилами · Принять':r.welcome+'  ×';
 $('#private-scroll').before(el);
 el.onclick=()=>{
  if(!must){if(!quiet)localStorage.setItem(tag,r.welcome);el.remove();return}
  const d=popup('Правила','<div class="nx-fields"><p>'+esc(r.welcome)+'</p><p>'+esc(r.rules)+'</p><button class="form-primary">Принять</button></div>');
  d.querySelector('.form-primary').onclick=()=>plus('accept',{t:r.id,rules:r.rules}).then(()=>{d.close();localStorage.setItem(tag,r.welcome);roomRules(room)}).catch(failure)
 }
}
async function govern(room,people,owner,manager){
 const t=room.id,r=await plus('info',{t}).catch(failure);if(!r?.id)return;
 const d=popup('Управление','<div class="nx-fields">'+(owner?'<label>Приветствие<textarea name="welcome" maxlength="600">'+esc(r.welcome)+'</textarea></label><label>Обязательные правила<textarea name="rules" maxlength="2000">'+esc(r.rules)+'</textarea></label>'+(room.kind==='channel'?'<label><input type="checkbox" name="listed" '+(r.listed?'checked':'')+'> Показать в каталоге и разрешить подписку</label>':'')+'<button class="form-primary" id="nx-config">Сохранить</button>':'<p>'+esc(r.rules||'Правил нет')+'</p>')+
 (manager?'<label>Участник<select id="nx-member">'+people.filter(p=>![room.owner_id,user.id].includes(p.id)).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.display_name)+' @'+esc(p.username)+'</option>').join('')+'</select></label><label>Ограничить отправку<select id="nx-mins"><option value="60">На час</option><option value="1440">На сутки</option><option value="10080">На неделю</option><option value="0">Снять ограничение</option></select></label><button class="form-alt" id="nx-mute">Применить</button>'+(owner?'<button class="form-alt danger" id="nx-transfer">Передать владение</button>':''):'')+
 '<h3>Вступления и выходы</h3><section id="nx-events"></section></div>');
 const run=(op,p)=>plus(op,{t,...p}).then(()=>{d.close();hint('Сохранено');refreshRooms();if(activeRoom?.id===t){roomRules(room);roomInfo()}}).catch(failure);
 if(owner){
  $('#nx-config').onclick=()=>run('config',{rules:d.querySelector('[name=rules]').value.trim(),welcome:d.querySelector('[name=welcome]').value.trim(),listed:!!d.querySelector('[name=listed]')?.checked});
  $('#nx-transfer').onclick=()=>{
   const select=$('#nx-member');if(!select.value)return;
   const confirm=prompt('Вы потеряете права владельца. Чтобы передать их '+select.selectedOptions[0].textContent+', введите название «'+room.title+'»');
   if(confirm===room.title)run('transfer',{confirm,who:select.value})
  }
 }
 if(manager)$('#nx-mute').onclick=()=>{if($('#nx-member').value)run('mute',{who:$('#nx-member').value,mins:+$('#nx-mins').value})};
 const rows=await plus('events',{t}).catch(()=>[]);
 if(d.open&&Array.isArray(rows))$('#nx-events').innerHTML=rows.map(e=>'<p>'+esc(fullDate(e.stamp))+' · '+(e.joined?'Вступление':'Выход')+' · '+esc(e.display_name)+'</p>').join('')||'Событий пока нет'
}
let mentionSeq=0;
$('#message-body').addEventListener('input',async e=>{
 const input=e.target,r=activeRoom,q=input.value.slice(0,input.selectionStart).match(/(?:^|\s)@([\wа-яё]*)$/i),seq=++mentionSeq;
 $('#nx-tags')?.remove();if(!r||!q)return;
 const data=await plus('members',{t:r.id}).catch(()=>[]);
 if(!Array.isArray(data)||seq!==mentionSeq||r!==activeRoom)return;
 const el=document.createElement('div');el.id='nx-tags';if(canManage(r))data.unshift({username:'все',display_name:'Все участники'});
 for(const p of data.filter(p=>(p.username+' '+p.display_name).toLowerCase().includes(q[1].toLowerCase())).slice(0,6)){
  const b=document.createElement('button');b.textContent=p.display_name+' @'+p.username;
  b.onclick=()=>{input.setRangeText('@'+p.username+' ',input.selectionStart-q[1].length-1,input.selectionStart,'end');el.remove();input.focus();input.dispatchEvent(new Event('input'))};el.append(b)
 }
 if(el.children.length)$('#message-form').before(el)
});
function channelDirectory(){
 const d=popup('Популярные каналы','<div class="nx-fields"><input class="pulse-search" type="search" placeholder="Поиск по названию и описанию"><section></section></div>'),input=d.querySelector('input'),el=d.querySelector('section');
 let seq=0;
 input.oninput=async()=>{
  const id=++seq,data=await plus('directory',{query:input.value}).catch(failure);
  if(!Array.isArray(data)||seq!==id)return;
  el.replaceChildren();if(!data.length)el.textContent='Открытых каналов не найдено';
  for(const r of data){
   const b=document.createElement('button');b.className='setting-row';b.textContent=r.title+' · '+r.members+' · '+(r.subscribed?'Открыть':'Подписаться');
   b.onclick=async()=>{try{if(!r.subscribed)await plus('subscribe',{t:r.id});await refreshRooms();d.close();window.dispatchEvent(new Event('nex:close-settings'));openTarget('room:'+r.id)}catch(err){failure(err)}};el.append(b)
  }
 };input.oninput()
}
async function archive17(){
 const data=await sb.from('nex_feed').select('id,author,body,story,created_at,has_photo,clip,story_hours').eq('author',user.id).eq('story',true).order('created_at',{ascending:false}).limit(1000);
 if(data.error)return failure(data.error);
 const d=popup('Мои истории','<div class="nx-directory"></div>'),list=d.querySelector('.nx-directory');
 if(!data.data.length)list.textContent='Здесь появятся ваши истории';
 for(const item of data.data){
  const b=document.createElement('button');b.className='setting-row';b.textContent=fullDate(item.created_at)+' · '+(item.body||'История');
  b.onclick=()=>{d.close();shownProfile=profile;feedRows=data.data.map(x=>({...x,archived:true}));storyView(item.id)};list.append(b)
 }
}
function vault(){
 if(!user)return;
 hiddenSettings(user.id,[...chats.map(x=>[x.person.id,x.person.display_name]),...rooms.map(x=>[x.id,x.title])],()=>{if(thread()&&hiddenChat(user.id,thread().t))closePeer();renderChats()})
}
function callDuration(r){
 const sec=Math.max(0,Math.floor((Date.parse(r.ended_at)-Date.parse(r.answered_at))/1000));return Number.isFinite(sec)?' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):''
}
async function cards17(p){
 try{
 const {data}=await sb.from('nex_call_log').select('*').or('caller.eq.'+p.id+',callee.eq.'+p.id).order('stamp',{ascending:false}).limit(10);
 if(!data?.length||peer?.id!==p.id)return;
 $('#nx-call-cards')?.remove();
 const el=document.createElement('details');el.id='nx-call-cards';el.innerHTML='<summary>Звонки · '+esc(fullDate(data[0].stamp))+esc(callDuration(data[0]))+'</summary>';
 for(const r of data){const b=document.createElement('button');b.textContent=fullDate(r.stamp)+' · '+({missed:'Пропущен',declined:'Отклонён',ringing:'Вызов',answered:'Разговор'}[r.state]||'Звонок')+callDuration(r)+' ↗';b.onclick=()=>calls.choose(p);el.append(b)}
 $('#private-scroll').before(el)
 }catch{}
}
const checkedMissed=new Set(),sessionBegin=Date.now();
async function missedCalls(){
 if(!unlocked||locked()||document.hidden||!user)return;
 try{
 const {data}=await sb.from('nex_call_log').select('*').eq('callee',user.id).eq('state','missed').gt('stamp',new Date(sessionBegin-60000).toISOString()).order('stamp',{ascending:false}).limit(5);
 for(const r of data||[]){
  if(checkedMissed.has(r.room)||hiddenChat(user.id,r.caller))continue;checkedMissed.add(r.room);
  const p=chats.find(x=>x.person.id===r.caller)?.person||(await sb.from('nex_profiles').select(columns).eq('id',r.caller).maybeSingle()).data;
  if(p&&unlocked&&!locked()){notice('Пропущенный · '+p.display_name,'Перезвонить',()=>calls.choose(p));if(peer?.id===p.id)cards17(p)}break
 }
 }catch{}
}
setInterval(missedCalls,20000);
window.addEventListener('nex:call-ended',()=>{if(peer)setTimeout(()=>peer&&cards17(peer),900)});
themeLink();


window.addEventListener('nex:relock-vault',()=>{if(!user)return;if(hiddenChat(user.id,thread()?.t))closePeer();renderChats()});
boot();
