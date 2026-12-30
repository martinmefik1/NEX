import {popup} from './pulse.js?v=180';
import {hint} from './capture.js?v=180';

const codeFormat=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function serviceCode(url,param='service'){
 try{
  const u=new URL(url,location.href);
  if(u.username||u.password||u.origin!==location.origin||u.pathname.replace(/index\.html$/,'')!==location.pathname.replace(/index\.html$/,''))return '';
  const token=u.searchParams.get(param);
  return codeFormat.test(token||'')?token:''
 }catch{return ''}
}
const serviceUrl=code=>location.origin+location.pathname+'?service='+encodeURIComponent(code);
const formatDate=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'устройства';
function add(parent,tag,css,text){
 const node=document.createElement(tag);if(css)node.className=css;if(text!==undefined)node.textContent=text;parent.append(node);return node
}
const section=(p,css='')=>add(p,'div',css);
const note=(p,t)=>add(p,'p','ws-note',t);
const row=p=>section(p,'ws-row');
const errors=[
 ['slot taken','Это время уже заняли. Обновите список.'],['stale slot','Запись изменилась на другом устройстве. Обновите список.'],
 ['booking limit','Можно иметь до пяти будущих записей у этого владельца.'],['bad date','Укажите будущее время в пределах двух лет.'],
 ['stale version','Карточка изменилась на другом устройстве. Прежде чем продолжить, откройте её заново.'],
 ['limit exceeded','Слишком много данных для одной операции.'],['unavailable','Доступ закрыт или ссылка устарела.'],
 ['inactive session','Войдите в NEX ещё раз.'],['invalid commands','Добавьте хотя бы одну команду.']
];
function explain(e){
 if(e?.local)return e.message;
 if(e?.code==='23505')return 'Название или команда уже используются. Проверьте повторы.';
 return errors.find(([s])=>e?.message?.includes(s))?.[1]||'Не удалось выполнить действие. Проверьте соединение и повторите.'
}
function invalid(t){throw Object.assign(Error(t),{local:true})}
function act(parent,label,fn,style=''){
 const b=add(parent,'button','ws-btn '+style,label);b.type='button';
 b.onclick=async()=>{
  if(b.disabled)return;
  const d=b.closest('dialog');b.disabled=true;b.setAttribute('aria-busy','true');
  try{const msg=d?.querySelector('.ws-error');if(msg)msg.textContent='';await fn(b)}
  catch(e){if(d?.open){const box=d.querySelector('.ws-error');if(box){box.textContent=explain(e);box.scrollIntoView({block:'nearest'})}else hint(explain(e))}}
  finally{b.disabled=false;b.removeAttribute('aria-busy')}
 };return b
}
function field(parent,title,value='',opts={}){
 const label=add(parent,'label','ws-label',title);
 const input=add(label,opts.multi?'textarea':'input','');
 if(!opts.multi)input.type=opts.type||'text';
 input.value=value;input.placeholder=opts.hint||'';input.maxLength=opts.max||220;
 if(opts.multi)input.rows=opts.multi;
 return input
}
function dialog(title){
 const d=popup(title,'<div class="ws-content"></div><div class="ws-error" role="alert"></div>');d.classList.add('ws-panel');
 const body=d.querySelector('.ws-content');return {d,body}
}
function describe(p,tag,title,sub,kind){
 const h=section(p,'ws-hero '+(kind||''));add(h,'small','',tag);add(h,'h3','',title);
 if(sub)note(h,sub);return h
}
function call(ctx){
 return async(op,x={})=>{
  if(ctx.valid&&!ctx.valid())invalid('Откройте раздел заново.');
  const r=await ctx.sb.rpc('nex_workspace',{op,x});
  if(ctx.valid&&!ctx.valid())invalid('Сеанс изменился.');
  if(r.error)throw r.error;
  return r.data
 }
}
function confirmAction(title,text,label,fn,red=false){
 const {d,body}=dialog(title);note(body,text);const bar=row(body);
 act(bar,'Назад',()=>d.close());act(bar,label,async()=>{await fn();d.close()},red?'danger':'primary')
}
function actionsForLink(ctx,area,card){
 const url=serviceUrl(card.share_code),bar=row(area);
 act(bar,'Открыть',()=>openService(ctx,card.share_code));
 act(bar,'QR',async()=>{
  const {qrImage}=await import('./extras.js?v=180');
  const src=await qrImage(url);
  if(!area.closest('dialog[open]')||ctx.valid&&!ctx.valid())return;
  const {body}=dialog('QR-код для доступа');add(body,'h3','',card.title);
  const image=add(body,'img','ws-code');image.alt='QR-код для открытия в NEX';image.src=src;
  note(body,'Покажите код человеку рядом. Сканирование откроет карточку в NEX. Если закрыть доступ, код тоже перестанет работать.')
 });
 act(bar,'Ссылка',async b=>{try{await navigator.clipboard.writeText(url);b.textContent='Скопировано'}catch{const f=field(area,'Скопируйте ссылку',url);f.readOnly=true;f.select()}});
 act(bar,'В чат',()=>{
  const {d,body}=dialog('Поделиться в NEX');
  note(body,'Выберите получателя. Любой пользователь NEX с этой ссылкой сможет открыть карточку.');
  const people=ctx.people();if(!people.length){note(body,'Нет доступных чатов. Скопируйте ссылку и передайте её лично.');return}
  for(const person of people)act(body,person.display_name+' · @'+person.username,()=>confirmAction('Отправить ссылку?',card.title+' → @'+person.username,'Отправить',async()=>{
   if(ctx.valid&&!ctx.valid())invalid('Откройте раздел заново.');await ctx.send({k:'dm',t:person.id},url);d.close();hint('Ссылка отправлена')
  }))
 },'primary')
}
function oldData(ctx,key){
 try{return JSON.parse(localStorage.getItem('nex.service.'+ctx.user.id+'.'+key)||'null')}catch{return null}
}
function entry(parent,title,text){
 const box=section(parent,'ws-entry'),left=section(box,'ws-copy');add(left,'strong','',title);if(text)note(left,text);return box
}
function slotDays(host,slots,render,selected){
 const date=s=>new Date(s.begins).toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric',weekday:'short'});
 if(slots.length<7){render(slots);return}
 const days=new Set(slots.map(date));
 if(days.size<2){render(slots);return}
 const select=add(host,'select','ws-select');select.ariaLabel='Дата записи';
 add(select,'option','','Все даты').value='';
 for(const day of days)add(select,'option','',day);
 select.value=days.has(selected)?selected:'';
 select.onchange=()=>render(select.value?slots.filter(s=>date(s)===select.value):slots,select.value);
 select.onchange()
}
function timeRow(list,s){
 const box=entry(list,s.service,formatDate(s.begins));
 if(s.name)add(box.firstChild,'small','',s.name+(s.username?' · @'+s.username:' · Личная запись'));
 return box
}
function shareSettings(ctx,area,card,change){
 const live=!!card.share_code;
 const sec=section(area,'ws-sharing');
 const toggle=entry(sec,live?'Открыто по ссылке':'Доступ только вам',live?'Ссылку можно отключить в любой момент.':'Доступ для других пользователей выключен.');
 act(toggle,live?'Закрыть':'Открыть',()=>confirmAction(live?'Закрыть доступ?':'Открыть доступ по ссылке?',
 live?'Старая ссылка перестанет действовать. Сохранённые данные останутся в аккаунте.':
 (card.kind==='business'?'Авторизованные пользователи со ссылкой увидят ваше имя пользователя, услуги и свободное время. Они смогут записаться.':'Авторизованные пользователи со ссылкой увидят ваш @ник и смогут получать ответы бота на команды.'),
 live?'Закрыть доступ':'Создать ссылку',()=>change(live?'hide':'publish'),live),live?'':'primary');
 if(live)actionsForLink(ctx,sec,card)
}
function businessForm(ctx,existing,onSave){
 const {d,body}=dialog(existing?'Изменить карточку':'Мой бизнес');
 const rpc=call(ctx),legacy=!existing&&oldData(ctx,'business');
 const title=field(body,'Название',existing?.title,{max:80,hint:'Например, VAG FEATURE'});
 const hours=field(body,'График',existing?.hours,{hint:'Ежедневно с 10 до 22'});
 const services=field(body,'Услуги и цены',existing?.details,{multi:5,max:2000,hint:'По одной услуге на строку'});
 if(legacy&&(legacy.name||legacy.services)){
  act(body,'Заполнить из этого браузера',()=>{title.value=legacy.name||'';hours.value=legacy.hours||'';services.value=legacy.services||''})
 }
 note(body,existing?.share_code?'Изменения появятся в уже открытой по ссылке карточке.':'Карточка сохранится в вашем аккаунте. Ссылку можно включить отдельно.');
 act(body,'Сохранить',async()=>{
  if(!title.value.trim())invalid('Введите название.');
  const card=await rpc('save',{kind:'business',id:existing?.id,version:existing?.version,title:title.value.trim(),hours:hours.value.trim(),details:services.value.trim()});
  d.close();onSave(card)
 },'primary')
}
function addTimes(ctx,card,paint){
 const {d,body}=dialog('Добавить время'),rpc=call(ctx);
 const kind=add(body,'select','ws-select');kind.ariaLabel='Тип времени';
 for(const [key,label] of [['open','Свободное время для клиентов'],['private','Личная запись владельца']])add(kind,'option','',label).value=key;
 const name=field(body,'Клиент','',{hint:'Видно только вам'});name.parentElement.hidden=true;
 const service=field(body,'Услуга и цена','',{hint:'Диагностика · 1 000 ₽'});
 const start=field(body,'Начало · '+zone(),'',{type:'datetime-local'});
 const n=field(body,'Количество окон','1',{type:'number'});n.min=1;n.max=24;
 const spacing=field(body,'Интервал, минут','60',{type:'number'});spacing.min=5;spacing.max=720;
 kind.onchange=()=>{const privateEntry=kind.value==='private';name.parentElement.hidden=!privateEntry;n.parentElement.hidden=spacing.parentElement.hidden=privateEntry};
 note(body,'Совпадающее время пропускается. Личные записи не видны посетителям.');
 act(body,'Добавить',async()=>{
  const personal=kind.value==='private',amount=personal?1:+n.value,mins=personal?60:+spacing.value,stamp=Date.parse(start.value);
  if(personal&&!name.value.trim())invalid('Укажите клиента.');
  if(!service.value.trim()||!Number.isFinite(stamp)||stamp<=Date.now())invalid('Укажите услугу и будущее время.');
  if(!Number.isInteger(amount)||!Number.isInteger(mins)||amount<1||amount>24||mins<5||mins>720)invalid('Укажите от 1 до 24 окон и интервал от 5 до 720 минут.');
  const slots=Array.from({length:amount},(_,i)=>({begins:new Date(stamp+60000*mins*i).toISOString(),service:service.value.trim(),privateLabel:personal?name.value.trim():null}));
  const next=await rpc('slots',{kind:'business',id:card.id,slots});
  d.close();paint(next);hint('Расписание обновлено')
 },'primary')
}
function business(ctx){
 const {d,body}=dialog('NEX Business'),rpc=call(ctx);
 let mode='office',seq=0,filter='future';
 const tabs=row(body),main=section(body,'ws-stack');
 const office=act(tabs,'Мой бизнес',()=>reload('office')),booked=act(tabs,'Мои записи',()=>reload('mine'));
 const update=act(tabs,'↻',()=>reload(mode));update.ariaLabel='Обновить';
 const paint=card=>{
  if(!d.open||mode!=='office')return;seq++;main.replaceChildren();
  if(!card){
   describe(main,'БИЗНЕС','Запись по ссылке','Создайте карточку услуг и добавьте свободное время. Клиенты смогут записаться через NEX.');
   act(main,'Создать карточку',()=>businessForm(ctx,null,paint),'primary');return
  }
  const action=async(op,extra={})=>paint(await rpc(op,{id:card.id,version:card.version,kind:'business',...extra}));
  const hero=describe(main,'КАРТОЧКА УСЛУГ',card.title,card.hours);
  if(card.details)note(hero,card.details);
  const tools=row(hero);act(tools,'Изменить',()=>businessForm(ctx,card,paint));
  act(tools,'Отправить текст',()=>shareText(ctx,'Карточка услуг',[card.title,card.hours,card.details].filter(Boolean).join('\n')));
  shareSettings(ctx,main,card,action);
  const old=oldData(ctx,'business')?.bookings;
  if(Array.isArray(old)&&old.length){
   act(main,'Импортировать личные записи · '+old.length,()=>confirmAction('Перенести журнал в аккаунт?',
    'Имена, даты и услуги из этого браузера будут видны только вам. Даты читаются в часовом поясе '+zone()+'. Совпадающее время пропускается.','Перенести',async()=>{
     const slots=old.filter(v=>Number.isFinite(Date.parse(v.date))&&v.note&&v.name).map(v=>({begins:new Date(v.date).toISOString(),service:v.note,privateLabel:v.name}));
     if(!slots.length)invalid('Нет подходящих записей.');
     for(let i=0;i<slots.length;i+=150)await action('slots',{slots:slots.slice(i,i+150)});
     hint('Импорт завершён. Оригиналы остались на устройстве.')
    }))
  }
  const upcoming=card.slots.filter(s=>Date.parse(s.begins)>Date.now());
  const head=row(main);add(head,'h4','','Расписание');act(head,'＋ Время',()=>addTimes(ctx,card,paint),'primary');
  note(main,'По времени устройства · '+zone());
  const choices=row(main),out=section(main,'ws-stack');
  function filterTimes(k){
   filter=k;out.replaceChildren();for(const b of choices.children)b.setAttribute('aria-pressed',String(b.value===k));
   const slots=k==='past'?card.slots.filter(s=>Date.parse(s.begins)<=Date.now()).reverse():k==='busy'?upcoming.filter(s=>s.name):upcoming;
   if(!slots.length)note(out,'Здесь пока нет записей.');
   for(const s of slots){
    const t=timeRow(out,s);t.classList.toggle('taken',!!s.name);
    const tools=section(t,'ws-tools');
    if(s.client)act(tools,'Чат',()=>{document.querySelectorAll('dialog.pulse-dialog:not(.in-call)').forEach(el=>el.close());window.dispatchEvent(new Event('nex:close-settings'));ctx.openTarget('dm:'+s.client)});
    if(s.name&&k!=='past')act(tools,'Подтвердить в чате',()=>shareText(ctx,'Подтверждение записи',[card.title,'Подтверждаю запись',s.service,formatDate(s.begins)+' · '+zone()].join('\n'),s.client));
    const del=act(tools,'×',()=>confirmAction('Удалить время?',formatDate(s.begins)+(s.name?' · '+s.name:'')+(s.client?'. Клиент потеряет эту запись. Предупредите его в чате.':''),'Удалить',()=>action('remove',{slot:s.id,client:s.client}),true),'danger');
    del.ariaLabel='Удалить время'
   }
  }
  for(const [k,l] of [['future','Все · '+upcoming.length],['busy','Занято · '+upcoming.filter(s=>s.name).length],['past','Прошлые']])act(choices,l,()=>filterTimes(k)).value=k;
  filterTimes(filter)
 };
 async function reload(tab){
  mode=tab;const run=++seq;office.setAttribute('aria-pressed',mode==='office');booked.setAttribute('aria-pressed',mode==='mine');
  main.replaceChildren();note(main,'Загрузка…');
  try{
   if(tab==='office'){
    const cards=await rpc('list',{kind:'business'});const card=cards.length?await rpc('get',{kind:'business',id:cards[0].id}):null;
    if(seq===run)paint(card);return
   }
   const mine=await rpc('mine');if(seq!==run||!d.open)return;
   main.replaceChildren();note(main,'Ваши записи по ссылке · '+zone());
   if(!mine.length)note(main,'Когда вы запишетесь к специалисту, здесь появятся дата, время и услуга.');
   for(const a of mine){
    const t=timeRow(main,a);add(t.firstChild,'small','',a.title+' · @'+a.username);
    if(Date.parse(a.begins)>Date.now())act(t,'Отменить',()=>cancelBooking(rpc,a,()=>reload(tab)),'danger')
   }
  }catch(e){if(run===seq){main.replaceChildren();note(main,explain(e))}}
 }
 reload('office')
}
function cancelBooking(rpc,a,then){
 confirmAction('Отменить запись?',a.service+' · '+formatDate(a.begins)+'. Это время снова станет свободным.','Отменить запись',async()=>{await rpc('cancel',{slot:a.id});await then()},true)
}

function shareText(ctx,title,text,personId){
 const {d,body}=dialog(title);
 note(body,text);
 const people=ctx.people().filter(p=>!personId||p.id===personId);
 if(!people.length){note(body,'Нет доступных чатов.');return}
 for(const p of people)act(body,p.display_name+' · @'+p.username,()=>confirmAction('Отправить в чат?',text+'\n\nПолучатель · @'+p.username,'Отправить',async()=>{
  if(ctx.valid&&!ctx.valid())invalid('Откройте раздел заново.');
  await ctx.send({k:'dm',t:p.id},text);d.close();hint('Отправлено')
 }))
}
function botForm(ctx,existing,onSave,legacy){
 const {d,body}=dialog(existing?'Изменить бота':'Новый бот'),rpc=call(ctx);
 const title=field(body,'Имя бота',existing?.title||legacy?.name,{max:80,hint:'Помощник'});
 const details=field(body,'Приветствие',existing?.details,{multi:2,hint:'Чем поможет бот?',max:2000});
 const list=section(body,'ws-stack');
 function append(item={}){
  if(list.children.length>=60&&!item.command)invalid('Максимум 60 команд.');
  const box=section(list,'ws-command');
  const cmd=field(box,'Команда',item.command,{hint:'/цены',max:100});cmd.autocapitalize='none';
  const reply=field(box,'Ответ',item.reply,{multi:3,hint:'Напишите, что ответит бот',max:2000});
  act(box,'Убрать команду',()=>{if(list.children.length===1){cmd.value='';reply.value='';cmd.focus()}else box.remove()},'plain');
  return cmd
 }
 for(const item of existing?.commands||legacy?.commands||[{}])append(item);
 act(body,'＋ Команда',()=>append().focus());
 note(body,existing?.share_code?'Изменения будут доступны по текущей ссылке.':'Бот сохранится в вашем аккаунте. Вы сами решаете, когда открывать доступ.');
 act(body,'Сохранить бота',async()=>{
  const commands=[...list.children].map(node=>({command:node.querySelector('input').value.trim(),reply:node.querySelector('textarea').value.trim()}));
  if(commands.length>60)invalid('Оставьте до 60 команд. Исходные данные останутся в браузере.');
  if(!title.value.trim()||commands.some(r=>!r.command||!r.reply))invalid('Заполните имя, команды и ответы.');
  if(new Set(commands.map(c=>c.command.toLowerCase())).size!==commands.length)invalid('Команда повторяется. Измените её или уберите лишнюю строку.');
  if(title.value.length>80||commands.some(r=>r.command.length>100||r.reply.length>2000))invalid('Сократите имя до 80 символов, команду до 100, ответ до 2 000.');
  const card=await rpc('save',{kind:'bot',id:existing?.id,version:existing?.version,title:title.value.trim(),details:details.value.trim(),commands});
  d.close();onSave(card)
 },'primary')
}
function chatWithBot(ctx,area,commands,ask,preview=false){
 add(area,'h4','',preview?'Проверить ответы':'Команды');
 const chips=row(area),result=section(area,'ws-result');result.setAttribute('aria-live','polite');
 const form=section(area,'ws-compose'),input=field(form,'Своя команда','',{hint:commands[0],max:100});input.autocapitalize='none';
 const submit=act(form,'Выполнить',async()=>{
  const cmd=input.value.trim();if(!cmd)invalid('Введите команду.');
  const {reply}=await ask(cmd);
  if(!area.isConnected)return;
  result.replaceChildren();add(result,'small','',cmd);
  add(result,'p','',reply||'Такой команды нет. Выберите одну из кнопок выше.');
  if(reply&&preview)act(result,'Поделиться ответом',()=>shareText(ctx,'Ответ бота',reply),'plain');
  result.scrollIntoView({block:'nearest'})
 },'primary');
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit.click()}};
 for(const cmd of commands)act(chips,cmd,()=>{if(!submit.disabled){input.value=cmd;submit.click()}},'chip')
}
function bots(ctx){
 const {d,body}=dialog('NEX Bots'),rpc=call(ctx);
 let seq=0;
 function render(card){
  if(!d.open)return;seq++;body.replaceChildren();
  const bar=row(body);act(bar,'‹ Все боты',load);act(bar,'Изменить',()=>botForm(ctx,card,render));
  describe(body,'МОЙ БОТ',card.title,card.details,'bot');
  const action=op=>rpc(op,{kind:'bot',id:card.id,version:card.version});
  shareSettings(ctx,body,card,async op=>render(await action(op)));
  chatWithBot(ctx,body,card.commands.map(c=>c.command),async cmd=>card.commands.find(c=>c.command===cmd.toLowerCase())||{},true);
  act(body,'Удалить бота',()=>confirmAction('Удалить бота?',card.title+' и все его команды будут удалены из аккаунта. Ссылка перестанет работать.','Удалить',async()=>{await action('delete');await load()},true),'danger')
 }
 async function load(){
  const run=++seq;body.replaceChildren();note(body,'Загрузка…');
  try{
   const cards=await rpc('list',{kind:'bot'});if(run!==seq||!d.open)return;
   body.replaceChildren();
   describe(body,'КОМАНДЫ','Мои боты','Бот отвечает по ссылке, даже когда у вас закрыт NEX. Доступа к перепискам у него нет.','bot');
   act(body,'Создать бота',()=>botForm(ctx,null,render),'primary');
   for(const c of cards){
    const box=entry(body,c.title,'Команд · '+c.total+'   '+(c.published?'По ссылке':'Только вам'));
    act(box,'Настроить',async()=>{const card=await rpc('get',{kind:'bot',id:c.id});if(run===seq)render(card)})
   }
   const legacy=oldData(ctx,'bot');
   if(Array.isArray(legacy)&&legacy.length){
    note(body,'На этом устройстве остались команды. Проверьте их перед сохранением в аккаунт.');
    const groups=new Map();
    for(const c of legacy){
     if(!c?.name||!c.command||!c.reply)continue;
     if(!groups.has(c.name))groups.set(c.name,[]);groups.get(c.name).push(c)
    }
    for(const [name,commands] of groups)act(body,'Импортировать · '+name,()=>botForm(ctx,null,render,{name,commands}))
   }
  }catch(e){if(run===seq){body.replaceChildren();note(body,explain(e));act(body,'Повторить',load)}}
 }
 load()
}
export function manage(ctx,key){return key==='business'?business(ctx):bots(ctx)}
export function openService(ctx,code){
 if(!codeFormat.test(code)||ctx.valid&&!ctx.valid())return;
 const {d,body}=dialog('Сервис NEX'),rpc=call(ctx);let seq=0,selectedDay='';
 function paint(card){
  if(!d.open)return;
  seq++;body.replaceChildren();
  const bot=card.kind==='bot';
  d.querySelector('header strong').textContent=bot?'NEX Bots':'NEX Business';
  const hero=describe(body,(bot?'БОТ':'УСЛУГИ')+'  ·  @'+card.username,card.title,card.hours,card.kind);
  if(card.details)note(hero,card.details);
  if(card.own)note(hero,'Предпросмотр для владельца');
  if(bot){
   chatWithBot(ctx,body,card.commands,cmd=>rpc('ask',{code,command:cmd}));return
  }
  const header=row(body);add(header,'h4','','Расписание');act(header,'Обновить',load);
  note(body,'Время на вашем устройстве · '+zone());
  if(!card.slots.length)note(body,'Свободного времени пока нет.');
  const picker=section(body),list=section(body,'ws-stack');
  slotDays(picker,card.slots,(values,day='')=>{
   selectedDay=day;
   picker.hidden=!picker.childElementCount;
   list.replaceChildren();
   for(const s of values){
   const t=timeRow(list,s);
   if(s.mine){
    t.classList.add('taken');add(t.firstChild,'small','','Вы записаны');
    act(t,'Отменить',()=>cancelBooking(rpc,s,load),'danger')
   }else if(!card.own){
    act(t,'Записаться',()=>confirmAction('Подтвердить запись?',card.title+'\n'+s.service+'\n'+formatDate(s.begins)+' · '+zone()+'\n\nВладелец увидит ваше имя и @ник. Запись появится в разделе «Мои записи».','Подтвердить',async()=>{
     paint(await rpc('book',{code,slot:s.id}))
    }),'primary')
   }
   }
  },selectedDay)
 }
 async function load(){
  const run=++seq;body.replaceChildren();note(body,'Загрузка…');
  try{const card=await rpc('open',{code});if(seq===run)paint(card)}
  catch(e){if(run===seq){body.replaceChildren();note(body,explain(e));act(body,'Повторить',load)}}
 }
 load()
}
