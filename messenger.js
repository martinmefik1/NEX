import {badge} from './identity.js?v=51';

const $=s=>document.querySelector(s), root=$('#app'), gate=$('#gate'), dialog=$('#account-dialog');
const URL_BASE='https://gngipfezkloewlwmpqer.supabase.co', KEY='sb_publishable_1PG7y_l63ZoGZD56wIkd7g_63V-E0uJ';
const REDIRECT='https://martinmefik1.github.io/NEX/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sb,user=null,profile=null,peer=null,chats=[],channel=null,generation=0,busy=false,refreshing=false,lastRender='',unlocked=false,found=null,mfaFactor=null,enrollment=null,recovering=false;
const columns='id,username,display_name,is_official,bio';
const verified=p=>p?.is_official===true?badge('Официальный аккаунт NEX'):'';
const initials=n=>String(n||'?').trim().slice(0,1).toUpperCase();
const profileView=p=>'<div class="modal-center"><div class="person-avatar profile-avatar" style="margin:auto">'+esc(initials(p.display_name))+'</div><h3 class="profile-name">'+esc(p.display_name)+verified(p)+'</h3><p>@'+esc(p.username)+'</p>'+(p.is_official?'<div class="official-caption">Официальный аккаунт NEX</div>':'')+(p.bio?'<p class="profile-bio">'+esc(p.bio)+'</p>':'')+'</div>';
const clock=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
const normalize=v=>String(v||'').trim().replace(/^@/,'').toLowerCase();
const validName=v=>/^[a-z0-9_]{3,24}$/.test(v)&&!['nex','nex_official','admin','support','nex_support'].includes(v);
function errText(e){
 const m=String(e?.message||''),code=e?.code||'';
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
   if(dialog.open)dialog.close();
   $('#account-content').textContent='';
   if($('#dialog').open)$('#dialog').close();
   root.classList.remove('in-chat','dm-mode');
 }
}
function modal(title,body){
 if(!unlocked){
   $('#gate-content').innerHTML='<div class="gate-heading"><h1>'+esc(title)+'</h1></div>'+body;
   return;
 }
 if($('#dialog').open)$('#dialog').close();
 $('#account-content').innerHTML='<div class="modal-head"><h2>'+esc(title)+'</h2><button class="icon-btn" data-nex="close" aria-label="Закрыть">×</button></div>'+body;
 if(!dialog.open)dialog.showModal();
}
const field=(label,name,type,extra='')=>'<label class="form-field">'+label+'<input name="'+name+'" type="'+type+'" '+extra+' required></label>';
const submit=t=>'<button class="form-primary" type="submit">'+t+'</button><p class="form-error" id="account-error" role="alert"></p>';
const alt=(action,title)=>'<button type="button" class="form-alt" data-nex="'+action+'">'+title+'</button>';
const idField=(v='')=>'<label class="form-field">Уникальный @ID<div class="username-input"><span>@</span><input name="username" type="text" pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="your_id" value="'+esc(v)+'" required></div></label><p class="auth-note">От 3 до 24 символов: латинские буквы, цифры и _ . Другие пользователи смогут найти вас по этому ID.</p>';
const codeField=()=>field('Код подтверждения','code','text','inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000"');
const authEmail='autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@example.com"';
function welcome(){
 modal('Добро пожаловать в NEX','<p class="gate-copy">Создайте аккаунт, чтобы найти друзей и начать общаться.</p><button class="form-primary" data-nex="signup">Зарегистрироваться</button><button class="secondary-primary" data-nex="login">Войти</button>');
}
function auth(mode='login'){
 if(!sb){modal('Нет подключения','<p class="gate-copy">Не удалось подключиться к сервису авторизации.</p><button class="form-primary" data-nex="retry">Повторить</button>');return;}
 if(mode==='signup')modal('Создать аккаунт','<p class="gate-copy">Ваш профиль и переписки будут доступны после регистрации.</p><form id="nex-signup">'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" placeholder="Как вас зовут"')+idField()+field('Электронная почта','email','email',authEmail)+field('Пароль','password','password','minlength="8" autocomplete="new-password"')+field('Повторите пароль','confirm','password','minlength="8" autocomplete="new-password"')+submit('Зарегистрироваться')+'</form>'+alt('login','Уже есть аккаунт? Войти'));
 else if(mode==='reset')modal('Восстановление пароля','<form id="nex-reset">'+field('Электронная почта','email','email',authEmail)+submit('Отправить ссылку')+'</form>'+alt('login','Вернуться ко входу'));
 else modal('Войти в NEX','<p class="gate-copy">Введите почту и пароль своего аккаунта.</p><form id="nex-login">'+field('Электронная почта','email','email',authEmail)+field('Пароль','password','password','autocomplete="current-password"')+submit('Войти')+'</form>'+alt('signup','Создать аккаунт')+alt('reset','Забыли пароль?'));
}
function profileForm(edit=false){
 modal(edit?'Редактировать профиль':'Завершите регистрацию','<form id="nex-profile">'+field('Имя','display_name','text','maxlength="60" autocomplete="nickname" value="'+esc(profile?.display_name||'')+'"')+idField(profile?.username||'')+'<label class="form-field">О себе<textarea name="bio" maxlength="180" rows="3" placeholder="Расскажите о себе">'+esc(profile?.bio||'')+'</textarea></label>'+submit('Сохранить профиль')+'</form>'+(!edit?alt('logout','Выйти из аккаунта'):''));
}
function account(){
 if(!unlocked)return;
 modal('Мой профиль',profileView(profile)+'<div class="own-email"><span>Электронная почта</span><strong>'+esc(user?.email||'')+'</strong></div>'+'<button class="setting-row" data-nex="edit-profile">Редактировать профиль <span>›</span></button><button class="setting-row" data-nex="copy-id">Скопировать @ID <span>›</span></button><button class="setting-row" data-nex="security">Конфиденциальность и безопасность <span>›</span></button><button class="setting-row danger" data-nex="logout">Выйти из аккаунта</button><p class="form-error" id="account-error" role="status"></p>');
}
function find(){
 if(!unlocked)return;
 modal('Новый чат','<p class="auth-note">Введите уникальный @ID пользователя NEX, чтобы написать ему.</p><form id="nex-find">'+field('ID пользователя','username','text','placeholder="@your_id" autocomplete="off" autocapitalize="none" spellcheck="false"')+submit('Найти пользователя')+'</form><div id="search-results"></div>');
}
async function security(){
 if(!unlocked)return;
 modal('Безопасность','<p class="auth-note">Загрузка настроек безопасности…</p>');
 try{
   const r=await sb.auth.mfa.listFactors();if(r.error)throw r.error;
   if(!unlocked||!dialog.open)return;
   const factors=r.data.totp.filter(f=>f.status==='verified');
   modal('Безопасность','<div class="security-status"><span class="security-dot '+(factors.length?'enabled':'')+'"></span><div><strong>Двухфакторная аутентификация</strong><small>'+(factors.length?'Включена — код нужен при входе':'Выключена')+'</small></div></div><p class="auth-note">Используйте Google Authenticator, Microsoft Authenticator или приложение «Пароли» на iPhone. Код меняется каждые 30 секунд.</p>'+factors.map(f=>'<div class="factor-row"><span>'+esc(f.friendly_name||'Authenticator')+'</span><button type="button" class="danger" data-nex="remove-factor" data-id="'+esc(f.id)+'">Удалить</button></div>').join('')+'<button class="form-primary" data-nex="enroll">'+(factors.length?'Добавить резервное приложение':'Подключить 2FA')+'</button><p class="auth-note">Добавьте резервный способ до потери доступа к основному приложению. Не передавайте код настройки другим людям.</p><button class="setting-row" data-nex="change-password">Изменить пароль <span>›</span></button><button class="setting-row" data-nex="account">Мой профиль <span>›</span></button><p class="form-error" id="account-error" role="alert"></p>');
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
function renderChats(){const q=$('#chat-search').value.trim().toLowerCase(),isChannels=document.querySelector('.folder[data-action="channels"]')?.classList.contains('active');const visible=isChannels?[]:chats.filter(c=>(c.person.display_name+' @'+c.person.username+' '+c.last.body).toLowerCase().includes(q));$('#real-chats').innerHTML=visible.map(c=>'<button class="chat-row real-chat '+(peer?.id===c.person.id&&root.classList.contains('dm-mode')?'selected':'')+'" data-nex="peer" data-id="'+esc(c.person.id)+'"><span class="person-avatar">'+esc(initials(c.person.display_name))+'</span><span class="chat-copy"><span class="chat-top"><span class="channel-name">'+esc(c.person.display_name)+verified(c.person)+'</span><time>'+esc(clock(c.last.created_at))+'</time></span><span class="chat-bottom"><span>'+esc((c.last.sender_id===user?.id?'Вы: ':'')+c.last.body)+'</span></span></span></button>').join('');const official=!$('#channel-row').hidden;$('.count').textContent=String(visible.length+(official?1:0));$('#empty-search').hidden=official||visible.length>0}
async function refresh(){if(!profile||!user||refreshing)return;refreshing=true;const g=generation,u=user.id;try{const {data,error:e}=await sb.from('nex_messages').select('id,sender_id,recipient_id,body,created_at').order('created_at',{ascending:false}).limit(300);if(e)throw e;if(g!==generation)return;const map=new Map();for(const m of data){const id=m.sender_id===u?m.recipient_id:m.sender_id;if(!map.has(id))map.set(id,m)}const ids=[...map.keys()];let people=[];if(ids.length){const r=await sb.from('nex_profiles').select('id,username,display_name,is_official,bio').in('id',ids);if(r.error)throw r.error;people=r.data}if(g!==generation)return;const byId=new Map(people.map(p=>[p.id,p]));chats=ids.filter(id=>byId.has(id)).map(id=>({person:byId.get(id),last:map.get(id)}));renderChats();if(peer&&root.classList.contains('dm-mode'))await messages();label('Подключено к NEX')}catch(e){if(g===generation)label('Нет связи с сервером')}finally{refreshing=false}}
async function messages(){const p=peer,u=user,g=generation;if(!p||!u)return;const {data,error:e}=await sb.from('nex_messages').select('id,sender_id,recipient_id,body,created_at').or('and(sender_id.eq.'+u.id+',recipient_id.eq.'+p.id+'),and(sender_id.eq.'+p.id+',recipient_id.eq.'+u.id+')').order('created_at',{ascending:false}).limit(100);if(g!==generation||peer?.id!==p.id)return;if(e){$('#message-status').textContent=errText(e);return}const html=data.slice().reverse().map(m=>'<div class="private-msg '+(m.sender_id===u.id?'out':'')+'"><div class="private-bubble">'+esc(m.body)+'<time>'+esc(clock(m.created_at))+'</time></div></div>').join('')||'<div class="empty-search">Начните разговор</div>';if(html!==lastRender){const box=$('#private-scroll'),near=box.scrollHeight-box.scrollTop-box.clientHeight<140;$('#private-messages').innerHTML=html;if(near||!lastRender)box.scrollTop=box.scrollHeight;lastRender=html}}
function openPeer(p){if(!p||!profile)return;peer=p;lastRender='';$('#message-body').value='';$('#message-status').textContent='';$('#peer-avatar').textContent=initials(p.display_name);$('#peer-name').innerHTML=esc(p.display_name)+verified(p);$('#peer-username').textContent=p.is_official?'Официальный аккаунт NEX':'@'+p.username;$('#private-messages').innerHTML='<div class="empty-search">Загрузка…</div>';root.classList.add('in-chat','dm-mode');$('#channel-row').classList.remove('selected');if(dialog.open)dialog.close();if(matchMedia('(max-width:700px)').matches&&location.hash!=='#dm')history.pushState({screen:'dm'},'','#dm');renderChats();messages()}
function closePeer(){peer=null;lastRender='';root.classList.remove('dm-mode','in-chat');$('#private-messages').textContent='';$('#message-body').value='';if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);renderChats()}

function clearChats(){
 peer=null;found=null;chats=[];lastRender='';refreshing=false;
 root.classList.remove('dm-mode','in-chat');
 $('#private-messages').textContent='';$('#message-body').value='';$('#message-status').textContent='';
 $('#real-chats').textContent='';$('#chat-search').value='';
 if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search);
 if(channel){sb.removeChannel(channel);channel=null}
}
async function syncSession(session){
 const g=++generation;
 setAccess(false);clearChats();profile=null;user=session?.user||null;enrollment=null;mfaFactor=null;
 if(!user){recovering=false;welcome();return}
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
  const r=await sb.from('nex_profiles').select(columns).eq('id',user.id).maybeSingle();
  if(g!==generation)return;
  if(r.error)throw r.error;
  profile=r.data;
  if(!profile){profileForm();return}
  $('#gate-content').textContent='';setAccess(true);
  if(!matchMedia('(max-width:700px)').matches)root.classList.add('in-chat');
  $('#account-btn').innerHTML=esc('@'+profile.username)+verified(profile);
  label('Подключено к NEX');renderChats();
  const id=user.id;
  channel=sb.channel('nex-'+id+'-'+g)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_messages',filter:'recipient_id=eq.'+id},()=>{if(g===generation)refresh()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nex_messages',filter:'sender_id=eq.'+id},()=>{if(g===generation)refresh()})
    .subscribe();
  refresh();
 }catch(e){
   if(g!==generation)return;
   modal('Не удалось открыть аккаунт','<p class="form-error">'+esc(errText(e))+'</p><button class="form-primary" data-nex="retry-session">Повторить</button>'+alt('logout','Выйти'));
 }
}
async function currentSession(){const r=await sb.auth.getSession();if(r.error)throw r.error;return r.data.session}
async function boot(){
 try{
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm');
  sb=createClient(URL_BASE,KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  sb.auth.onAuthStateChange((event,session)=>{
   if(event==='PASSWORD_RECOVERY'){recovering=true;setTimeout(()=>syncSession(session),0);return}
   if(event==='INITIAL_SESSION'||event==='SIGNED_OUT'||(event==='SIGNED_IN'&&!busy&&session?.user?.id!==user?.id))setTimeout(()=>syncSession(session),0);
   if(event==='TOKEN_REFRESHED'&&!busy&&unlocked)setTimeout(async()=>{
     try{const a=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(a.error||a.data.nextLevel==='aal2'&&a.data.currentLevel!=='aal2')await syncSession(await currentSession())}catch{}
   },0);
  });
  setInterval(()=>{if(document.visibilityState==='visible'&&unlocked)refresh()},5000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&unlocked)refresh()});
 }catch(e){modal('NEX недоступен','<p class="gate-copy">Не удалось подключиться к сервису. Проверьте интернет и повторите.</p><button class="form-primary" data-nex="retry">Повторить</button>')}
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.action==='open'&&unlocked){
  if(peer){peer=null;lastRender='';root.classList.remove('dm-mode');if(location.hash==='#dm')history.replaceState(null,'',location.pathname+location.search)}
  root.classList.add('in-chat');renderChats();return
 }
 if(['all','channels'].includes(b.dataset.action)&&unlocked){renderChats();return}
 const a=b.dataset.nex;if(!a||busy)return;
 if(!unlocked&&!['signup','login','reset','logout','retry','retry-session'].includes(a))return;
 try{
  switch(a){
   case'retry':location.reload();break;
   case'retry-session':await syncSession(await currentSession());break;
   case'account':account();break;
   case'peer-info':if(peer)modal('Профиль',profileView(peer));break;
   case'find':find();break;
   case'close':
    if(enrollment){const id=enrollment.id;enrollment=null;await sb.auth.mfa.unenroll({factorId:id})}
    dialog.close();break;
   case'login':auth();break;
   case'signup':auth('signup');break;
   case'reset':auth('reset');break;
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
    busy=true;const r=await sb.auth.signOut({scope:'local'});if(r.error)throw r.error;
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
 if(!unlocked&&!['nex-signup','nex-login','nex-reset','nex-new-password','nex-profile','nex-mfa'].includes(form.id))return;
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
  }else if(form.id==='nex-login'){
   const r=await sb.auth.signInWithPassword({email:String(d.get('email')).trim(),password:d.get('password')});
   if(r.error)throw r.error;await syncSession(r.data.session);
  }else if(form.id==='nex-reset'){
   const r=await sb.auth.resetPasswordForEmail(String(d.get('email')).trim(),{redirectTo:REDIRECT});if(r.error)throw r.error;
   modal('Проверьте почту','<p class="auth-note">Если аккаунт существует, придёт ссылка для восстановления пароля.</p>'+alt('login','Ко входу'));
  }else if(form.id==='nex-new-password'){
   if(d.get('password')!==d.get('confirm')){error('Пароли не совпадают.');return}
   const r=await sb.auth.updateUser({password:d.get('password')});if(r.error)throw r.error;
   recovering=false;await syncSession(await currentSession());if(unlocked)modal('Пароль изменён','<p class="auth-note">Новый пароль сохранён.</p>'+alt('account','Мой профиль'));
  }else if(form.id==='nex-profile'){
   if(!user)return;
   const values={display_name:String(d.get('display_name')).trim(),username:normalize(d.get('username')),bio:String(d.get('bio')||'').trim()};
   if(!validName(values.username)||!values.display_name){error('Укажите имя и допустимый уникальный @ID.');return}
   const r=profile?await sb.from('nex_profiles').update(values).eq('id',user.id):await sb.from('nex_profiles').insert(values);
   if(r.error)throw r.error;await syncSession(await currentSession());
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
   $('#search-results').innerHTML='<button class="search-result" type="button" data-nex="found"><span class="person-avatar">'+esc(initials(found.display_name))+'</span><span><strong>'+esc(found.display_name)+verified(found)+'</strong><small>@'+esc(found.username)+'</small></span><span class="search-write">Написать ›</span></button>';
  }else if(form.id==='message-form'){
   const p=peer,u=user,body=$('#message-body').value.trim();if(!p||!u||!profile||!body)return;
   $('#message-status').textContent='';const id=crypto.randomUUID();
   const r=await sb.from('nex_messages').insert({id,recipient_id:p.id,body});if(r.error)throw r.error;
   if(peer?.id===p.id&&user?.id===u.id){$('#message-body').value='';await messages()}refresh();
  }
 }catch(e){if(form.id==='message-form')$('#message-status').textContent=errText(e);else error(errText(e))}
 finally{busy=false;if(btn)btn.disabled=false}
});
$('#chat-search').addEventListener('input',()=>{if(unlocked)renderChats()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!enrollment)dialog.close()});
dialog.addEventListener('cancel',e=>{if(enrollment)e.preventDefault()});
dialog.addEventListener('close',()=>{if(!dialog.open)$('#account-content').textContent=''});
window.addEventListener('popstate',()=>{if(peer&&location.hash!=='#dm')closePeer()});
$('#message-body').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();$('#message-form').requestSubmit()}});
boot();
