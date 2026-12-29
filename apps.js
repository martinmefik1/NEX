import {popup} from './pulse.js?v=170';
import {hint} from './capture.js?v=170';
import {saveFile} from './studio.js?v=170';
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
export async function watchTogether({m,c,plus,src,current}){
 const d=popup('NEX Together','<div class="nx-fields"><video playsinline controls style="width:100%;max-height:54dvh"></video><p>Оба откройте «Смотреть вместе» у этого видео. Управление общее.</p><div class="nx-toolbar"></div></div>');
 const v=d.querySelector('video'),bar=d.querySelector('.nx-toolbar');
 let last='',busy=false;
 const sync=async(set=false)=>{
  if(!current(c)||!d.open){d.close();return}
  if(busy)return;busy=true;
  try{
   const a=await plus('watch',{id:m.id,action:set?'set':'get',playing:!v.paused,pos:v.currentTime});
   if(!a?.stamp||!d.open)return;
   const pos=Math.min(v.duration||Infinity,+a.position_s+(a.playing?Number(a.elapsed):0));
   if(last!==a.stamp||Math.abs(pos-v.currentTime)>1.6)v.currentTime=pos;
   last=a.stamp;if(a.playing&&v.paused&&pos<v.duration)await v.play().catch(()=>{});else if(!a.playing)v.pause()
  }finally{busy=false}
 };
 try{v.src=await src()}catch{d.close();fail();return}
 button(bar,'Воспроизвести обоим',async()=>{await v.play();await sync(true)});
 button(bar,'Пауза обоим',()=>{v.pause();return sync(true)});
 button(bar,'Синхронизировать здесь',()=>sync(true));
 const timer=setInterval(()=>sync().catch(()=>{}),1250);
 d.addEventListener('close',()=>{clearInterval(timer);v.pause();v.removeAttribute('src')})
}

const el=(tag,parent,text='')=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x};
function field(box,label,placeholder,type='text'){
 const l=el('label',box,label),f=el('input',l);f.type=type;f.placeholder=placeholder;f.maxLength=220;return f
}
function more(ctx,key,name){
 const {user,people,plus,send,openTarget}=ctx,d=popup('NEX '+name,'<div class="nx-fields"></div>'),box=d.querySelector('.nx-fields');
 const storageKey='nex.service.'+user.id+'.'+key;
 const read=(fallback=[])=>{try{return JSON.parse(localStorage.getItem(storageKey))||fallback}catch{return fallback}};
 const save=v=>localStorage.setItem(storageKey,JSON.stringify(v));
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
  const list=el('section',box);let timer;
  const refresh=async(action,id)=>{
   const data=await plus('near',{action,id});if(!d.open)return;
   if(!data?.code){clearInterval(timer);mine.value='';img.hidden=true;list.textContent='Срок действия истёк';return}
   if(data.code!==mine.value){mine.value=data.code;const {qrImage}=await import('./extras.js?v=170');img.src=await qrImage(data.code)}
   list.replaceChildren();if(action==='join')el('p',list,'Ожидаем подтверждения');
   for(const p of data.peers)button(list,(p.matched?'Открыть чат':'Разрешить обмен')+' · @'+p.username,async()=>{
    if(!p.matched)return refresh('allow',p.id);
    await ctx.sb.from('nex_thread_prefs').upsert({kind:'dm',target:p.id,contact:true},{onConflict:'actor,kind,target'});
    d.matched=true;document.querySelectorAll('dialog.pulse-dialog').forEach(w=>w.close());window.dispatchEvent(new Event('nex:close-settings'));openTarget('dm:'+p.id)
   })
  };
  button(box,'Скопировать мой код',()=>navigator.clipboard.writeText(mine.value));
  button(box,'Предложить обмен',async()=>{if(!/^[a-f\d-]{36}$/i.test(input.value.trim()))return hint('Проверьте код');await refresh('join',input.value.trim())},'form-primary');
  refresh('start').catch(fail);timer=setInterval(()=>refresh('list').catch(()=>{}),3000);
  d.addEventListener('close',()=>{clearInterval(timer);if(!d.matched)plus('near',{action:'quit'}).catch(()=>{})});return
 }
 if(key==='business'){
  const model=read({bookings:[]});el('p',box,'Карточка услуг и журнал записей на этом устройстве. Подтверждение можно отправить клиенту в NEX.');
  const title=field(box,'Название','Например, VAG FEATURE'),hours=field(box,'Часы работы','10:00–22:00'),services=el('textarea',box);
  services.placeholder='Услуги и цены, каждая с новой строки';services.rows=4;
  title.value=model.name||'';hours.value=model.hours||'';services.value=model.services||'';
  const commit=()=>{Object.assign(model,{name:title.value,hours:hours.value,services:services.value});save(model)};
  button(box,'Сохранить карточку',()=>{commit();hint('Сохранено')},'form-primary');
  const who=choose();button(box,'Отправить карточку',()=>direct(who,[title.value,hours.value,services.value].filter(Boolean).join('\n')));
  const date=field(box,'Новая запись','','datetime-local'),note=field(box,'Услуга','Название, цена, адрес');
  const list=el('section',box);
  function paint(){
   list.replaceChildren();for(const item of model.bookings.sort((a,b)=>a.date.localeCompare(b.date))){
    const desc=item.date.replace('T',' ')+' · '+item.note;
    el('p',list,item.name+' · '+desc);
    const bar=el('div',list);bar.className='nx-toolbar';
    button(bar,'Подтвердить в чате',()=>{who.value=item.id;return direct(who,[model.name,'Подтверждаю запись',desc].join('\n'))});
    button(bar,'Убрать',()=>{if(confirm('Убрать запись из журнала?')){model.bookings=model.bookings.filter(a=>a!==item);commit();paint()}})
   }
  }
  button(box,'Добавить запись',()=>{if(!who.value||!date.value||!note.value.trim())return hint('Укажите чат, время и услугу');
   if(model.bookings.some(b=>b.date===date.value))return hint('Это время занято');
   model.bookings.push({id:who.value,name:who.selectedOptions[0].textContent,date:date.value,note:note.value});commit();paint()
  });paint();return
 }
 if(key==='bot'){
  el('p',box,'Создайте локального бота с командами и ответами. Бот работает здесь без доступа к перепискам. Ответ можно отправить в выбранный чат.');
  const bots=read(),name=field(box,'Имя бота','Помощник'),command=field(box,'Команда','/price'),reply=field(box,'Ответ','Текст ответа');
  const list=el('section',box),run=field(box,'Команда для проверки','/price'),output=el('p',box),dest=choose();
  const paint=()=>{list.replaceChildren();for(const b of bots){
   const bar=el('div',list);bar.className='nx-toolbar';button(bar,b.name+' · '+b.command,()=>{run.value=b.command;name.value=b.name;output.textContent=b.reply});
   button(bar,'Удалить',()=>{bots.splice(bots.indexOf(b),1);save(bots);paint()})
  }};
  button(box,'Сохранить команду',()=>{if(!name.value.trim()||!command.value.trim()||!reply.value.trim())return hint('Заполните все поля');
   const b=bots.find(b=>b.name===name.value&&b.command===command.value);if(b)b.reply=reply.value;else bots.push({name:name.value,command:command.value,reply:reply.value});
   save(bots);paint()
  },'form-primary');
  button(box,'Выполнить',()=>{output.textContent=bots.find(b=>b.name===name.value&&b.command===run.value)?.reply||'Команда не найдена'});
  button(box,'Поделиться ответом',()=>output.textContent&&direct(dest,output.textContent));paint();return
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
