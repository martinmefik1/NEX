import {manage,serviceCode} from './workspace.js?v=180';
import {popup} from './pulse.js?v=180';
import {hint} from './capture.js?v=180';
import {saveFile} from './studio.js?v=180';
const fail=()=>hint('Не удалось выполнить действие. Проверьте подключение и доступ.');
const button=(parent,text,fn,style='setting-row')=>{const b=document.createElement('button');b.type='button';b.className=style;b.textContent=text;b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn(b)}catch{fail()}finally{b.disabled=false}};parent.append(b);return b};
export function services(ctx){
 const d=popup('Сервисы NEX','<div class="nx-app"></div>'),grid=d.querySelector('.nx-app');
 for(const [name,desc,key] of [['Connect','Мои устройства','connect'],['Music','Мои треки','music'],['Cloud','Мои файлы','cloud'],['Drive','Крупные кнопки','handsfree'],['Together','Совместный просмотр','watch'],['Business','Услуги и запись','business'],['Nearby','Обмен контактом','near'],['Bots','Свои команды','bot'],['Mini Apps','Мини-приложения','mini']]){
  const b=button(grid,'NEX '+name,()=>['connect','music','cloud'].includes(key)?drive(ctx,key,name):more(ctx,key,name),'');
  const label=document.createElement('small');label.textContent=desc;b.append(label)
 }
}
function drive({sb,user,plus},kind,name){
 const music=kind==='music',connect=kind==='connect';
 const d=popup('NEX '+name,'<div class="nx-fields"><p>'+(connect?'Откройте Connect на втором устройстве с этим аккаунтом. Список обновится автоматически.':music?'Выберите свои аудиофайлы. Плейлист доступен на ваших устройствах.':'Личные файлы доступны на ваших устройствах.')+' До 50 МБ на файл.</p><input type="file" multiple '+(music?'accept="audio/*"':'')+'><small></small>'+(music?'<audio controls style="width:100%"></audio>':'')+'<section></section></div>');
 const list=d.querySelector('section'),file=d.querySelector('input'),status=d.querySelector('small'),player=d.querySelector('audio'),store=sb.storage.from('nex-chat'),path=id=>user.id+'/'+kind+'/'+id;
 let rows=[],url,playing,seq=0;
 const draw=data=>{
  if(!d.open||!Array.isArray(data))return;rows=data;list.replaceChildren();
  if(!rows.length)list.textContent='Пока пусто';
  for(const item of rows){
   const el=document.createElement('div');el.className='nx-toolbar';list.append(el);
   const b=button(el,(music?'▷ ':'↓ ')+item.label,async()=>{
    const order=++seq,{data:blob,error}=await store.download(path(item.id));if(error)throw error;
    if(!d.open||seq!==order)return;
    if(!music)return saveFile(blob,item.label);
    if(url)URL.revokeObjectURL(url);
    playing=item.id;player.src=url=URL.createObjectURL(blob);status.textContent=item.label;await player.play()
   });b.style.flex='1';b.style.overflowWrap='anywhere';
   button(el,'×',async()=>{
    if(!confirm('Удалить «'+item.label+'» со всех ваших устройств?'))return;
    const r=await store.remove([path(item.id)]);if(r.error)throw r.error;
    draw(await plus('drive',{action:'remove',kind,id:item.id}))
   }).ariaLabel='Удалить файл'
  }
 };
 if(player)player.onended=()=>{const i=rows.findIndex(x=>x.id===playing);list.children[i+1]?.firstElementChild.click()};
 const refresh=async()=>draw(await plus('drive',{action:'list',kind}));
 file.onchange=async()=>{
  file.disabled=true;
  try{for(const f of file.files){
   if(!d.open)break;if(!f.size||f.size>52428800||music&&!f.type.startsWith('audio/')){hint('Неподходящий формат или размер');continue}
   status.textContent='Загрузка · '+f.name;
   const id=crypto.randomUUID(),r=await store.upload(path(id),f,{contentType:'application/octet-stream'});if(r.error)throw r.error;
   draw(await plus('drive',{action:'save',id,kind,label:f.name}));status.textContent='Загружено · '+f.name
  }}catch{status.textContent='Ошибка загрузки'}finally{file.disabled=false;file.value=''}
 };
 refresh().catch(fail);const timer=connect&&setInterval(()=>refresh().catch(()=>{}),3000);
 d.addEventListener('close',()=>{clearInterval(timer);player?.pause();if(url)URL.revokeObjectURL(url)})
}
// Coalesce gestures made during a request. A delayed poll must never undo a
// more recent local pause or seek, and applying remote changes must not echo.
export function syncPlayer(v,readOrWrite,active,report){
 let last='',busy=false,dirty=false,stopped=false,remotePlayback=null,remoteSeek=null,retryAfter=0;
 const valid=()=>!stopped&&active();
 async function run(write=false){
  if(!valid())return;
  if(write)dirty=true;
  if(busy||!v.readyState||v.seeking)return;
  busy=true;
  try{
   do{
    const send=dirty;dirty=false;
    const start=performance.now();
    const a=await readOrWrite(send?'set':'get',!v.paused&&!v.ended,v.currentTime);
    if(!valid())return;
    if(dirty||v.seeking)continue;
    if(!a?.stamp){report('Нажмите воспроизведение, чтобы начать.');continue}
    const changed=a.stamp!==last;last=a.stamp;
    const elapsed=Number(a.elapsed)||0;
    const pos=Math.min(v.duration||Infinity,Number(a.position_s)+(a.playing?elapsed+Math.min(.6,(performance.now()-start)/2000):0));
    const playing=a.playing&&pos<v.duration;
    if(!send&&Number.isFinite(pos)&&Math.abs(v.currentTime-pos)>(changed ? .22 : 1.6)){
     remoteSeek=pos;v.currentTime=pos
    }
    if(playing&&v.paused){
     if(!changed&&performance.now()<retryAfter)continue;
     remotePlayback='play';
     try{await v.play();retryAfter=0}
     catch{remotePlayback=null;retryAfter=performance.now()+8000;report('Нажмите воспроизведение для подключения.');continue}
    }else if(!playing&&!v.paused){
     remotePlayback='pause';v.pause()
    }
    if(valid()&&!dirty)report(playing?'Смотрим вместе':'На паузе')
   }while(dirty&&valid()&&!v.seeking)
  }catch{if(valid())report('Связь прервалась. Проверьте соединение и повторите действие.')}
  finally{busy=false;if(dirty&&!v.seeking&&v.readyState&&valid())run()}
 }
 function gesture(e){
  if(e.type==='seeked'){
   const applied=remoteSeek!==null&&Math.abs(v.currentTime-remoteSeek)<.55;
   remoteSeek=null;
   if(applied){if(dirty)run();return}
  }else if(e.type===remotePlayback){remotePlayback=null;return}
  else if(e.type==='pause'&&(v.ended||v.seeking||document.hidden))return;
  remotePlayback=null;run(true)
 }
 const events=['play','pause','seeked'];
 for(const ev of events)v.addEventListener(ev,gesture);
 return {pull:()=>run(),publish:()=>run(true),stop(){stopped=true;for(const ev of events)v.removeEventListener(ev,gesture)}}
}
export async function watchTogether({m,c,plus,src,current}){
 const d=popup('NEX Together','<div class="nx-fields"><video playsinline controls style="width:100%;max-height:54dvh"></video><strong role="status">Загрузка видео…</strong><p>Оба откройте «Смотреть вместе» у этого видео. Пауза и перемотка действуют для обоих.</p><div class="nx-toolbar"></div></div>');
 const v=d.querySelector('video'),bar=d.querySelector('.nx-toolbar'),status=d.querySelector('strong[role=status]');
 const valid=()=>d.open&&current(c)&&!document.documentElement.dataset.locked;
 const sync=syncPlayer(v,(action,playing,pos)=>plus('watch',{id:m.id,action,playing,pos}),valid,msg=>status.textContent=msg);
 const timer=setInterval(()=>{if(!valid())d.close();else if(!document.hidden)sync.pull()},1250);
 const close=()=>d.close();
 window.addEventListener('nex:locked',close);
 d.addEventListener('close',()=>{clearInterval(timer);window.removeEventListener('nex:locked',close);sync.stop();v.pause();v.removeAttribute('src');v.load()});
 v.onloadedmetadata=sync.pull;
 v.onerror=()=>{status.textContent='Не удалось открыть видео.'};
 try{const source=await src();if(!valid()){d.close();return}v.src=source}catch{d.close();fail();return}
 button(bar,'Воспроизвести обоим',()=>v.paused?v.play():sync.publish());
 button(bar,'Пауза обоим',()=>v.paused?sync.publish():v.pause());
 button(bar,'Синхронизировать здесь',sync.publish)
}


const el=(tag,parent,text='')=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x};
function field(box,label,placeholder,type='text'){
 const l=el('label',box,label),f=el('input',l);f.type=type;f.placeholder=placeholder;f.maxLength=220;return f
}
export function nearby(ctx,code){return more(ctx,'near','Nearby',code)}
function more(ctx,key,name,invite=''){
 if(key==='business'||key==='bot')return manage(ctx,key);
 const {people,plus,send,openTarget}=ctx,d=popup('NEX '+name,'<div class="nx-fields"></div>'),box=d.querySelector('.nx-fields');
 const choose=()=>{
  const select=el('select',box);select.ariaLabel='Собеседник';
  el('option',select,'Выберите чат').value='';
  for(const p of people())el('option',select,p.display_name+' · @'+p.username).value=p.id;
  return select
 };
 const direct=async(select,body)=>{
  if(!select.value)return hint('Выберите чат');
  if(!confirm('Отправить в чат «'+select.selectedOptions[0].textContent+'»?\n\n'+body))return;
  await send({k:'dm',t:select.value},body);hint('Отправлено')
 };
 if(key==='watch'){
  el('p',box,'Откройте личный чат и удерживайте видео или кружок. Оба участника выбирают «Смотреть вместе» в меню одного видео.');
  const select=choose();button(box,'Открыть чат',()=>{if(select.value){document.querySelectorAll('dialog.pulse-dialog').forEach(w=>w.close());window.dispatchEvent(new Event('nex:close-settings'));openTarget('dm:'+select.value)}});return
 }
 if(key==='handsfree'){
  el('p',box,'Настройте до поездки. Для распознавания браузер может передавать звук своему сервису.');const contact=choose(),presets=['Я в пути','Перезвоню позже','Я на месте'];
  const selected=el('p',box,'Выберите фразу или произнесите её');
  let phrase='',rec;
  const show=p=>{phrase=p;selected.textContent=p};
  for(const p of presets)button(box,p,()=>show(p),'form-primary');
  const speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(speech)button(box,'🎙 Голосовая команда',()=>{
   rec?.abort();rec=new speech();rec.lang='ru-RU';
   rec.onresult=e=>{
    const text=e.results[0][0].transcript.toLowerCase(),p=presets.find(x=>text.includes(x.toLowerCase()));
    if(p)show(p);else if(text.includes('отмен'))show('');else hint('Произнесите одну из трёх фраз')
   };
   rec.onerror=()=>hint('Распознавание недоступно');rec.start()
  });
  else el('small',box,'Этот браузер не поддерживает голосовые команды');
  button(box,'Подтвердить отправку',()=>phrase&&direct(contact,phrase),'form-primary');
  d.addEventListener('close',()=>rec?.abort());return
 }
 if(key==='near'){
  el('p',box,'Покажите QR человеку рядом или обменяйтесь временным кодом. Контакт откроется после взаимного согласия. Геолокация не нужна.');
  const img=el('img',box);img.width=168;img.style.margin='auto';img.alt='QR для обмена';
  const mine=field(box,'Код на 5 минут','');mine.readOnly=true;
  const input=field(box,'Код собеседника','Вставьте код');
  const list=el('section',box);let timer,pending=false,started=false,busy=false;
  const refresh=async(action,id)=>{
   if(busy||!d.open)return;
   busy=true;
   try{
   const data=await plus('near',{action,id});if(!d.open)return;
   if(!data?.code){clearInterval(timer);mine.value='';img.hidden=true;list.textContent='Срок действия истёк';return}
   started=true;
   if(action==='join')pending=true;
   if(data.code!==mine.value){
    mine.value=data.code;
    const {qrImage}=await import('./extras.js?v=180');
    img.src=await qrImage(location.origin+location.pathname+'?near='+data.code)
   }
   list.replaceChildren();if(pending&&!data.peers.some(p=>p.matched))el('p',list,'Ожидаем подтверждения');
   for(const p of data.peers)button(list,(p.matched?'Открыть чат':'Разрешить обмен')+' · @'+p.username,async()=>{
    if(!p.matched)return refresh('allow',p.id);
    const r=await ctx.sb.from('nex_thread_prefs').upsert({kind:'dm',target:p.id,contact:true},{onConflict:'actor,kind,target'});
    if(r.error)throw r.error;
    d.matched=true;document.querySelectorAll('dialog.pulse-dialog').forEach(w=>w.close());window.dispatchEvent(new Event('nex:close-settings'));openTarget('dm:'+p.id)
   })
   }finally{busy=false}
  };
  const poll=()=>{clearInterval(timer);timer=setInterval(()=>refresh('list').catch(()=>{}),3000)};
  const copy=button(box,'Скопировать мой код',()=>mine.value&&navigator.clipboard.writeText(mine.value));
  if(invite){
   input.value=invite;copy.hidden=img.hidden=mine.parentElement.hidden=true;
   el('p',list,'После подтверждения владелец кода увидит ваше имя и @ник.')
  }else{refresh('start').catch(fail);poll()}
  button(box,'Предложить обмен',async()=>{
   const value=input.value.trim(),token=serviceCode(value,'near')||value;
   if(!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(token))return hint('Проверьте код');
   if(busy)return hint('Дождитесь обновления кода');
   try{await refresh('join',token);poll()}catch{list.textContent='Проверьте код или попросите новый QR. Срок действия — 5 минут.'}
  },'form-primary');
  d.addEventListener('close',()=>{clearInterval(timer);if(started&&!d.matched&&ctx.valid?.())plus('near',{action:'quit'}).catch(()=>{})});return
 }
 if(key==='mini'){
  el('h3',box,'Разделить счёт');
  const sum=field(box,'Сумма, ₽','0','number'),n=field(box,'Число участников','2','number'),tip=field(box,'Чаевые, %','0','number'),out=el('p',box);
  for(const input of [sum,n,tip])input.oninput=()=>{out.textContent=+sum.value>0&&+n.value>=1&&Number.isInteger(+n.value)?'С каждого '+(+sum.value*(1+Math.max(0,+tip.value)/100)/+n.value).toFixed(2)+' ₽':''};
  const dest=choose();button(box,'Поделиться расчётом',()=>out.textContent&&direct(dest,out.textContent));
  el('h3',box,'Мини-игра · найди пару');
  const grid=el('div',box);grid.className='nx-app';grid.style.gridTemplateColumns='repeat(4,1fr)';
  const status=el('p',box);let round=0;
  const reset=()=>{
   grid.replaceChildren();status.textContent='';let open=null,score=0,tries=0,wait=false;const id=++round;
   for(const symbol of [...'★▲◆☀★▲◆☀'].sort(()=>Math.random()-.5)){
    const card=button(grid,'?',()=>{
     if(wait||card.textContent!=='?')return;
     card.textContent=symbol;if(!open){open=card;return}
     tries++;const prev=open;open=null;
     if(prev.textContent===symbol){if(++score===4)status.textContent='Все пары найдены за '+tries+' ходов';return}
     wait=true;setTimeout(()=>{if(round===id){prev.textContent=card.textContent='?';wait=false}},640)
    },'')
   }
  };button(box,'Заново',reset);reset()
 }
}
