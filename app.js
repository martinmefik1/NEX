import {extraPanel,applyFlow,renewMotion} from './flow.js?v=170';
import {highlighted} from './pulse.js?v=170';
import {selectMedia,sym} from './capture.js?v=170';
import {languages,language,chooseLanguage,locale} from './languages.js?v=170';
import {load,save} from './store.js?v=170';
import {badge} from './identity.js?v=170';
import {channel,posts} from './news.js?v=170';
const $=s=>document.querySelector(s),prefs=load(),media=matchMedia('(prefers-color-scheme: dark)'),mobile=matchMedia('(max-width:700px)');
const paths={settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',chat:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 10 10 0 0 1-4-.8L3 21l1.8-5A8.4 8.4 0 0 1 3 11.5a9 9 0 0 1 18 0Z"/>',pin:'<path d="m8 3 8 8-3 1-3 5-3-3-4 4m7-1-2 5"/>',back:'<path d="m14 6-6 6 6 6"/>',chevron:'<path d="m9 6 6 6-6 6"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',belloff:'<path d="m3 3 18 18M18 13V8a6 6 0 0 0-9-5M6 8c0 7-3 7-3 9h14m-7 4h4"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',moon:'<path d="M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10Z"/>'};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[n]||paths.info)+'</svg>';
const verified=badge('Официальный канал NEX');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=(v,short=false)=>new Intl.DateTimeFormat(locale(),{day:'numeric',month:short?'short':'long',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));
let timer;
function hydrate(){document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon));document.querySelectorAll('[data-verified]').forEach(x=>x.innerHTML=verified)}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),2500)}
function persist(){if(!save(prefs))toast('Не удалось сохранить настройку')}
function theme(){document.body.dataset.theme=prefs.theme;const dark=['dark','midnight','pine','coal','wine','deepsea'].includes(prefs.theme)||(prefs.theme==='system'&&media.matches);document.body.classList.toggle('dark',dark);document.body.dataset.accent=prefs.accent;document.body.dataset.wallpaper=prefs.wallpaper;
 const paint=accents.find(c=>c[0]===prefs.accent)?.[2]||prefs.customAccent;
 if(paint){
  const rgb=paint.slice(1).match(/../g).map(x=>parseInt(x,16));
  const l=(rgb[0]*299+rgb[1]*587+rgb[2]*114)/1000;
  const tone=(v,t)=>'#'+rgb.map(c=>Math.round(c*(1-t)+v*t).toString(16).padStart(2,'0')).join('');
  const solid=l>133?tone(0,1-126/l):paint;
  document.body.style.setProperty('--accent-solid',solid);
  document.body.style.setProperty('--accent',dark&&l<180?tone(255,(180-l)/(255-l)):dark?paint:solid);
  document.body.style.setProperty('--accent-soft','color-mix(in srgb,'+paint+' '+(dark?'22':'13')+'%,var(--panel))');
  document.body.style.setProperty('--chosen-accent',paint)
 }

 if(prefs.wallpaper==='custom'){try{const photo=localStorage.getItem('nex.wall');if(photo?.startsWith('data:image/jpeg;base64,'))document.body.style.setProperty('--my-photo','url("'+photo+'")')}catch{}}
 document.body.style.setProperty('--message-size',prefs.font+'px');$('meta[name=theme-color]').content=dark?'#191f2c':'#ffffff'}
function muteUI(){$('#mute-button [data-icon]').dataset.icon=prefs.muted?'belloff':'bell';$('#mute-button [data-icon]').innerHTML=icon(prefs.muted?'belloff':'bell');$('#mute-label').textContent=prefs.muted?'Включить уведомления':'Выключить уведомления'}
let newsState='loading';
const postMarkup=new WeakMap();
function renderPosts(q=''){
 const query=q.trim().toLowerCase(),filtered=posts.filter(p=>(p.title+' '+p.body).toLowerCase().includes(query)),publisher=$('#app').dataset.officialPublisher==='true';
 let day='';
 const list=$('#posts'),existing=new Map(Array.from(list.children,n=>[n.dataset.postId||n.querySelector('time')?.dateTime,n]));
 let cursor=list.firstElementChild;
 function place(key,html){
  let node=existing.get(key);
  if(!node||postMarkup.get(node)!==html){
   const tpl=document.createElement('template');tpl.innerHTML=html;node=tpl.content.firstElementChild;
   postMarkup.set(node,html);
  }
  if(cursor!==node)list.insertBefore(node,cursor);
  cursor=node.nextElementSibling;
 }
 for(const p of filtered){
 const divider=p.date!==day?'<div class="date-divider"><time datetime="'+esc(p.date)+'">'+date(p.date)+'</time></div>':'';
 day=p.date;
 if(divider)place(p.date,divider);
 place(p.id,'<article class="post" data-post-id="'+esc(p.id)+'"><div class="post-author">NEX NEWS '+verified+'</div>'+(p.photo_version?'<button class="post-album" data-album="'+esc(p.id)+'"><img class="post-photo"  data-photo="'+esc(p.photo_version)+'" data-id="'+esc(p.id)+'" alt="Фотография публикации">'+'</button>':p.art?'<div class="post-art"><div class="art-mark">NEX<span>.</span></div><div class="art-caption">MESSENGER · 01</div></div>':'')+(p.title?'<h3>'+highlighted(p.title,query)+'</h3>':'')+'<p>'+highlighted(p.body,query)+'</p>'+'<div class="post-meta"><div class="post-actions"><button data-action="copy" data-post="'+esc(p.id)+'" aria-label="Копировать публикацию">'+icon('copy')+' Копировать</button>'+(publisher?'<button data-nex="official-edit" data-id="'+esc(p.id)+'">Изменить</button><button class="post-remove" data-nex="official-delete" data-id="'+esc(p.id)+'">Удалить</button>':'')+'</div><time datetime="'+esc(p.created_at)+'">'+new Date(p.created_at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'</time></div></article>');
 }
 while(cursor){const next=cursor.nextElementSibling;cursor.remove();cursor=next}
 if(!filtered.length)list.innerHTML='<div class="empty-search">'+(newsState==='loading'?'Загрузка публикаций…':newsState==='error'?'Не удалось загрузить канал. <button class="text-btn" data-nex="official-refresh">Повторить</button>':query?'Публикации не найдены':'В канале пока нет публикаций')+'</div>';
 window.dispatchEvent(new Event('nex:load-photos'));
}
function updateNewsUI(e){
 newsState=e?.detail?.state||'ready';
 const last=posts.at(-1),timeline=$('#timeline'),near=timeline.scrollHeight-timeline.scrollTop-timeline.clientHeight<140;
 $('#official-compose').hidden=$('#app').dataset.officialPublisher!=='true';
 $('#preview').innerHTML=highlighted(last?(last.title||last.body||'Фото'):channel.description,$('#chat-search').value);$('#list-date').textContent=last?date(last.date,true):'';
 renderPosts($('#post-query').value);renderList();
 if((near||e?.detail?.scroll)&&!$('#post-query').value)timeline.scrollTop=timeline.scrollHeight;
}
function renderList(){
 const q=$('#chat-search').value.trim().toLowerCase().replace(/^@/,'');
 const folder=$('.folder.active'),groups=folder?.dataset.action==='groups';
 const news=$('#channel-row'),service=$('#service-row');
 news.hidden=folder?.dataset.action==='unread'||groups||!!folder?.dataset.noOfficial||!(channel.name+' '+channel.description+' '+posts.map(p=>p.title+' '+p.body).join(' ')).toLowerCase().includes(q);
 service.hidden=(folder?.dataset.action==='unread'&&$('#service-unread').hidden)||groups||!!folder?.dataset.noService||!('nex служебный канал входы безопасность аккаунта устройства сеансы '+$('#session-preview').textContent.toLowerCase()).includes(q);
 const last=posts.at(-1);
 $('#preview').innerHTML=highlighted(last?(last.title||last.body||'Фото'):channel.description,q);
 const count=Number(!news.hidden)+Number(!service.hidden)+$('#real-chats').childElementCount;
 $('#empty-search').hidden=!!count||!!$('#people-results').childElementCount;$('.count').textContent=count
}
let followChannel=true;
const channelScroll=$('#timeline');
channelScroll.addEventListener('scroll',()=>{if(channelScroll.clientHeight)followChannel=channelScroll.scrollHeight-channelScroll.scrollTop-channelScroll.clientHeight<120},{passive:true});
channelScroll.addEventListener('load',()=>{if(followChannel&&!$('#post-query').value)channelScroll.scrollTop=channelScroll.scrollHeight},true);
function openChannel(push=true,service=false){
 const app=$('#app'),id=service?'#service':'#nex';
 if(!app.hidden)window.dispatchEvent(new CustomEvent('nex:channel-open',{detail:{service}}));
 app.classList.toggle('service-mode',service);app.classList.add('in-chat');
 $('#channel-row').classList.toggle('selected',!service);$('#service-row').classList.toggle('selected',service);
 if(service)closeSearch();
 const timeline=service?$('#service-timeline'):channelScroll;followChannel=!service;
 timeline.scrollTop=timeline.scrollHeight;
 if(mobile.matches&&push&&location.hash!==id){
  const method=history.state?.screen==='channel'?'replaceState':'pushState';
  history[method]({screen:'channel'},'',id)
 }
}
function resetChannels(){
 const app=$('#app');
 app.classList.remove('in-chat','service-mode');$('#channel-row').classList.remove('selected');$('#service-row').classList.remove('selected');closeSearch()
}
function closeChannel(){
 if(mobile.matches&&history.state?.screen==='channel'){history.back();return}
 resetChannels()
}
function closeSearch(){$('#post-search').hidden=true;$('#post-query').value='';renderPosts()}
const panel=$('#settings-panel'),side=$('.sidebar');
function closeSettings(){
 if(!side.classList.contains('preferences'))return;
 const detail=$('#account-dialog');
 if(detail.open&&detail.dataset.locked==='true')return;
 if(detail.open&&detail.parentElement===side)detail.close();
 panel.hidden=true;panel.replaceChildren();side.classList.remove('preferences');
 document.querySelectorAll('.mobile-nav button').forEach(b=>b.classList.toggle('nav-active',b.dataset.action==='chat-home'));
}
window.addEventListener('nex:close-settings',closeSettings);
function modal(title,body){
 if(title==='Настройки'||['Поведение NEX','Оформление','Папки с чатами','Данные и память','Язык'].includes(title)||side.classList.contains('preferences')&&title==='Информация о канале'){
  const changed=panel.dataset.page!==title;
  panel.dataset.page=title;side.classList.add('preferences');panel.hidden=false;
  document.querySelectorAll('.mobile-nav button').forEach(b=>b.classList.toggle('nav-active',b.dataset.action==='settings'));
  const back=title==='Настройки'?'':'<button type="button" class="icon-btn" data-action="settings" aria-label="Назад">'+icon('back')+'</button>';
  panel.innerHTML='<div class="modal-head">'+back+'<h2>'+esc(title)+'</h2><button class="icon-btn" data-action="chat-home" aria-label="Закрыть" >'+icon('close')+'</button></div>'+body;
  if(changed){panel.scrollTop=0;renewMotion(panel)}return
 }
 $('#dialog').dataset.screen='info';$('#dialog-content').innerHTML='<div class="modal-head"><h2>'+esc(title)+'</h2><button class="icon-btn" data-action="close-modal" aria-label="Закрыть">'+icon('close')+'</button></div>'+body;if(!$('#dialog').open)$('#dialog').showModal()
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!side.classList.contains('preferences')||$('#dialog').open||$('#account-dialog').open)return;
 if(panel.dataset.page==='Настройки')closeSettings();else settings()
});
function info(){modal('Информация о канале','<div class="modal-center"><img class="avatar" src="./icons/news.svg?v=170" alt=""><h3>NEX NEWS '+verified+'</h3><p>Официальный канал</p></div><p>'+esc(channel.description)+'</p><button class="setting-row" data-action="mute"><span>'+icon(prefs.muted?'belloff':'bell')+' Уведомления</span><small>'+(prefs.muted?'Выключены':'Включены')+'</small></button><p class="modal-text">Публикации создаются редактором NEX и доступны всем зарегистрированным пользователям.</p>')}
const settingsIcons={globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3q8 9 0 18-8-9 0-18"/>',
 profile:'<circle cx="12" cy="8" r="3.2"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',contacts:'<circle cx="9" cy="8" r="3"/><path d="M3 19v-1a6 6 0 0 1 12 0v1m2-13a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4"/>',device:'<rect x="3" y="4" width="13" height="10" rx="2"/><path d="M7 18h5"/><rect x="16" y="9" width="5" height="12" rx="1"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',palette:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/>',storage:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'};
Object.assign(paths,settingsIcons,{
 pin:'<g transform="rotate(36 12 12)"><path d="M7 3h10M9 3v7l-4 5h14l-4-5V3m-3 12v6" stroke-width="2.1"/></g>',
 compose:'<path d="M12 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6"/><path d="m18 3 3 3-10 10-4 1 1-4Z"/>',
 send:'<path d="M3 4l18 8-18 8 3-8-3-8ZM6 12h15"/>',
 settings:'<path d="M10 2h4l.8 2.6 2 .9 2.5-1.1 2.1 3.5-2 2.1v4l2 2.1-2.1 3.5-2.5-1.1-2 .9L14 22h-4l-.8-2.6-2-.9-2.5 1.1-2.1-3.5 2-2.1v-4l-2-2.1 2.1-3.5 2.5 1.1 2-.9Z"/><circle cx="12" cy="12" r="3.6"/>',
 chat:'<path d="M8 18H6l-4 3 1-5a8 8 0 0 1 6-13h5a8 8 0 0 1 0 16h-3"/><path d="M8 9h8m-8 4h5"/>',
 device:'<rect x="2" y="4" width="16" height="12" rx="2"/><path d="M7 20h5m-2-4v4"/><rect x="15" y="9" width="7" height="12" rx="1.5" fill="var(--panel)"/>'
});
const themes=[['system','Как на устройстве'],['light','Светлая'],['dark','Тёмная'],['midnight','Полночь'],['pine','Хвойная'],['latte','Латте'],['lavender','Сирень'],['coal','Графит'],['wine','Бордо'],['deepsea','Глубина'],['mint','Мята'],['dawn','Рассвет'],['paper','Бумага']];
const accents=[['violet','Фиолетовый','#6957df'],['blue','Синий','#256dcc'],['teal','Бирюзовый','#00857c'],['rose','Розовый','#c43e7f'],['red','Коралловый','#e14b43'],['gold','Янтарный','#e99013'],['green','Зелёный','#259d4c'],['sky','Небесный','#3498ef'],['iris','Сливовый','#a446cf'],['slate','Графит','#647493']];
const setting=(name,label,ic,color,via='action',value='')=>'<button class="settings-item" data-'+via+'="'+name+'"><span class="settings-glyph '+color+'">'+icon(ic)+'</span><span class="settings-name">'+label+'</span>'+(value?'<small>'+esc(value)+'</small>':'')+'<span class="settings-chevron">'+icon('chevron')+'</span></button>';
function settings(){
 const app=$('#app');if($('#account-dialog').open){if($('#account-dialog').dataset.locked==='true')return;$('#account-dialog').close()}
 $('#dialog').dataset.screen='settings';
 const p=app.dataset,valid=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.profileAvatar||'');
 modal('Настройки','<div class="settings-profile"><button data-nex="account" class="settings-person"><span class="settings-avatar" data-profile-color="'+esc(p.profileColor||'violet')+'" '+(/^#[0-9a-f]{6}$/.test(p.profileColor)?'style="--user-color:'+p.profileColor+'"':'')+'>'+(valid?'<img alt="" src="'+esc(p.profileAvatar)+'">':esc((p.profileName||'N').slice(0,1).toUpperCase()))+'</span><span><strong>'+esc(p.profileName||'Мой профиль')+(p.profileOfficial==='true'?badge('Официальный аккаунт NEX'):'')+'</strong><small>'+esc(p.profileId||'')+'</small></span>'+icon('chevron')+'</button><button class="settings-edit" data-nex="edit-profile">Изменить профиль</button></div><div class="settings-group"><h3>Чаты</h3>'+setting('services17','Сервисы NEX','globe','blue','nex')+setting('channels17','Каталог каналов','chat','teal','nex')+setting('archive17','Архив историй','folder','green','nex')+setting('theme17','Конструктор тем и реакции','palette','rose','nex')+setting('appearance','Темы и фон чата','palette','violet','action',themes.find(t=>t[0]===prefs.theme)?.[1])+setting('notifications','Уведомления и звуки','bell','rose','nex')+setting('log','История звонков','device','green','nex')+setting('folders','Папки с чатами','folder','teal')+setting('flow','Поведение NEX','settings','blue')+'</div><div class="settings-group"><h3>Вход и безопасность</h3>'+setting('check17','Проверка безопасности','lock','green','nex')+setting('vault17','Скрытые чаты','folder','violet','nex')+setting('local-pin','Код-пароль приложения','lock','blue','nex')+setting('contacts-control','Контакты и звонки','contacts','green','nex')+setting('security','Пароль, 2FA и восстановление','lock','slate','nex')+setting('devices','Устройства и QR-код','device','amber','nex')+'</div><div class="settings-group"><h3>Приложение</h3>'+setting('language','Язык','globe','blue','action',languages[language()])+setting('storage','Данные и память','storage','green')+setting('info','NEX NEWS','info','blue')+setting('logout','Выйти из аккаунта','back','rose','nex')+'</div><div class="legal-links"><button data-legal="offer">Оферта</button><button data-legal="cookies">Cookie и данные сайта</button></div><p class="settings-version">NEX · 0.17.0</p>');
}
const wallpapers=[['dots','Точки'],['plain','Чистый'],['grid','Сетка'],['aurora','Северное сияние'],['ocean','Океан'],['sunset','Закат'],['waves','Волны'],['night','Космос']];
function languagePanel(){
 modal('Язык','<div class="language-list">'+Object.entries(languages).map(([id,name])=>'<button type="button" class="lang-option" data-action="language-choice" data-code="'+id+'" aria-pressed="'+(language()===id)+'"><span lang="'+id+'">'+name+'</span><span>'+(language()===id?'✓':'')+'</span></button>').join('')+'</div><p class="auth-note">Язык меняется только на этом устройстве. Тексты сообщений сохраняются в оригинале.</p>')
}
function appearance(){
 $('#dialog').dataset.screen='appearance';
 modal('Оформление','<div class="appearance-card"><div class="theme-preview"><div class="preview-bubble">Привет! 👋</div><div class="preview-bubble mine">На связи в NEX</div></div><h3>Тема</h3><div class="theme-select">'+themes.map(([id,label])=>'<button data-action="theme" data-theme="'+id+'" class="'+(prefs.theme===id?'active':'')+'" aria-pressed="'+(prefs.theme===id)+'">'+label+'</button>').join('')+'</div><h3>Цвет акцента</h3><div class="accent-options">'+accents.map(([id,label,paint])=>'<button class="accent-swatch '+(prefs.accent===id?'active':'')+'" style="background:'+paint+'" data-color="'+id+'" data-action="accent" aria-label="'+label+'" aria-pressed="'+(prefs.accent===id)+'"></button>').join('')+'</div><label class="custom-accent '+(prefs.accent==='custom'?'active':'')+'"><input id="custom-accent" type="color" value="'+prefs.customAccent+'">Свой цвет акцента</label><h3>Фон переписки</h3><button type="button" class="photo-pick photo-wall" data-action="wall-photo">'+sym('image')+' Выбрать своё фото</button><p class="auth-note" id="wall-status">'+(prefs.wallpaper==='custom'?'Установлено своё фото':'')+'</p><div class="wallpaper-options">'+wallpapers.map(([id,label])=>'<button class="wallpaper-choice '+(prefs.wallpaper===id?'active':'')+'" data-action="wallpaper" data-value="'+id+'" aria-pressed="'+(prefs.wallpaper===id)+'"><span class="wallpaper-thumb wall-'+id+'"><i></i><i></i></span><small>'+label+'</small></button>').join('')+'</div><label class="font-setting">Размер сообщений <strong id="font-value">'+prefs.font+' px</strong><input id="font-size" type="range" min="14" max="22" value="'+prefs.font+'"></label><p class="modal-text">Оформление сохраняется на этом устройстве.</p></div>');
}
function syncFolders(){for(const key of ['groups','channels']){const el=$('.folder[data-action='+key+']');if(el)el.hidden=!prefs.folders.includes(key)}}
function folderSettings(){ $('#dialog').dataset.screen='appearance';modal('Папки с чатами','<p class="modal-text">Выберите вкладки, которые будут видны в списке чатов.</p><div class="settings-section">'+[['groups','Группы'],['channels','Каналы']].map(([key,label])=>'<label class="switch-row"><strong>'+label+'</strong><input type="checkbox" data-folder-pref="'+key+'" '+(prefs.folders.includes(key)?'checked':'')+'></label>').join('')+'</div>')}
async function storage(){ $('#dialog').dataset.screen='appearance';modal('Данные и память','<div class="device-card"><div><strong>Локальные данные сайта</strong><small id="storage-size">Рассчитываем объём…</small></div></div><p class="modal-text">Очистка кэша удалит только сохранённые файлы сайта. Аккаунт, сообщения и настройки останутся.</p><button class="form-primary" data-action="clear-cache">Очистить кэш NEX</button><p id="cache-status" class="modal-text" role="status"></p>');try{const e=await navigator.storage?.estimate();if($('#storage-size'))$('#storage-size').textContent=e?.usage!=null?(e.usage/1024/1024).toFixed(2)+' МБ на этом сайте':'Объём недоступен'}catch{}}


async function wallpaperPhoto(file){
 const url=URL.createObjectURL(file);
 try{
  if(file.size>25000000||!file.type.startsWith('image/'))throw Error();
  const im=new Image();im.src=url;await im.decode();
  const c=document.createElement('canvas'),k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight));
  c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  localStorage.setItem('nex.wall',c.toDataURL('image/jpeg',.76));prefs.wallpaper='custom';persist();theme();if($('#wall-status'))appearance();
 }catch{if($('#wall-status'))$('#wall-status').textContent='Не удалось сохранить фото. Попробуйте изображение поменьше.'}finally{URL.revokeObjectURL(url)}
}
document.addEventListener('click',async e=>{const b=e.target.closest('button[data-action]');if(!b||$('#app').hidden)return;switch(b.dataset.action){case'open':openChannel();break;case'service':openChannel(true,true);break;case'back':closeChannel();break;case'all':case'unread':case'groups':case'channels':document.querySelectorAll('.folder').forEach(x=>x.classList.toggle('active',x.dataset.action===b.dataset.action));$('#chat-search').value='';$('#chat-search').dispatchEvent(new Event('input'));break;case'chat-home':if(panel.contains(b)&&panel.dataset.page!=='Настройки')settings();else closeSettings();break;case'settings':settings();break;case'appearance':appearance();break;case'language':languagePanel();break;case'language-choice':chooseLanguage(b.dataset.code);languagePanel();break;case'wall-photo':selectMedia('wallpaper',wallpaperPhoto);break;case'flow':modal('Поведение NEX',extraPanel());break;case'folders':folderSettings();window.dispatchEvent(new Event('nex:folders'));break;case'storage':await storage();break;case'clear-cache':{try{for(const key of await caches.keys())if(key.startsWith('nex-shell-'))await caches.delete(key);$('#cache-status').textContent='Кэш сайта очищен.'}catch{$('#cache-status').textContent='Не удалось очистить кэш.'}break}case'info':info();break;case'close-modal':$('#dialog').close();break;case'theme':prefs.theme=b.dataset.theme;persist();theme();appearance();break;case'accent':prefs.accent=b.dataset.color;persist();theme();appearance();break;case'wallpaper':prefs.wallpaper=b.dataset.value;try{localStorage.removeItem('nex.wall');document.body.style.removeProperty('--my-photo')}catch{}persist();theme();appearance();break;case'mute':prefs.muted=!prefs.muted;persist();muteUI();if($('#dialog').open||b.closest('#settings-panel'))info();else toast(prefs.muted?'Уведомления выключены на устройстве':'Уведомления включены на устройстве');break;case'search-posts':$('#post-search').hidden=false;$('#post-query').focus();break;case'close-search':closeSearch();break;case'copy':{const p=posts.find(x=>x.id===b.dataset.post);if(p)try{await navigator.clipboard.writeText(p.title+'\n\n'+p.body);toast('Публикация скопирована')}catch{toast('Копирование недоступно')}break}}});
document.addEventListener('input',e=>{if(e.target.id==='custom-accent'){prefs.accent='custom';prefs.customAccent=e.target.value;persist();theme();document.querySelectorAll('.accent-swatch').forEach(el=>{el.classList.remove('active');el.setAttribute('aria-pressed','false')});e.target.parentElement.classList.add('active')}
 if(e.target.id==='font-size'){prefs.font=Number(e.target.value);$('#font-value').textContent=prefs.font+' px';persist();theme()}});
$('#chat-search').addEventListener('input',renderList);$('#post-query').addEventListener('input',e=>renderPosts(e.target.value));$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog'))$('#dialog').close()});
function restoreSection(){
 if($('#app').hidden||$('#app').matches('.dm-mode,.saved-mode')&&location.hash==='#dm')return;
 if(['#nex','#service'].includes(location.hash)){
  const service=location.hash==='#service';
  if(mobile.matches&&history.state?.screen!=='channel'){
   history.replaceState(null,'',location.pathname+location.search);openChannel(true,service)
  }else openChannel(false,service)
 }else if(!mobile.matches&&!$('#app').classList.contains('dm-mode'))openChannel(false);
 else resetChannels()
}
window.addEventListener('popstate',restoreSection);
window.addEventListener('nex:restore-section',restoreSection);
media.addEventListener?.('change',theme);
mobile.addEventListener?.('change',()=>{
 if($('#app').matches('.dm-mode,.saved-mode'))return;
 if(!mobile.matches&&$('#app').classList.contains('service-mode'))return;
 restoreSection()
});
document.addEventListener('change',e=>{const key=e.target.dataset.folderPref;if(!key)return;prefs.folders=e.target.checked?[...new Set([...prefs.folders,key])]:prefs.folders.filter(v=>v!==key);persist();syncFolders();if($('.folder.active')?.hidden)$('.folder[data-action=all]').click()});
window.addEventListener('nex:channel-update',updateNewsUI);
hydrate();theme();syncFolders();muteUI();updateNewsUI({detail:{state:'loading'}});restoreSection();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').then(r=>r.update()).catch(()=>{});

