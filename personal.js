import {rich} from './studio.js?v=170';
import {highlighted,line,lightbox,popup} from './pulse.js?v=170';
import {selectMedia,hint,sym} from './capture.js?v=170';
import {flow} from './flow.js?v=170';

const $=q=>document.querySelector(q);
const jpeg=s=>/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s||'')?s:'';
const key=c=>c.k+':'+c.t;

// Instance lifetime is one authenticated session. Only icons are fetched in bulk.
export function personalChats({db,actor,valid,refresh,encodeAvatar,postImage,preview,fullDate,jump}){
 const icons=new Map(),saved={k:'saved',t:actor};
 let iconRev=0,wallRev=0,visible=null,screen=null,summary=null,summaryRev=0;
 const picture=c=>icons.get(key(c));
 const photo=c=>picture(c)?'<img alt="" src="'+picture(c)+'">':'';
 const bookmark=()=>photo(saved)||'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z"/></svg>';
 function repaint(){
  refresh();
  if(screen)screen.querySelector('.saved-icon').innerHTML=bookmark()
 }
 async function loadIcons(){
  const rev=++iconRev;
  const r=await db.from('nex_chat_pictures').select('kind,target,photo').eq('actor',actor).eq('slot','icon');
  if(!valid()||r.error||rev!==iconRev)return;
  icons.clear();
  for(const entry of r.data)if(jpeg(entry.photo))icons.set(entry.kind+':'+entry.target,entry.photo);
  repaint()
 }
 function query(c,slot,remove=false){
  const table=db.from('nex_chat_pictures');
  return (remove?table.delete():table.select('photo')).eq('actor',actor).eq('kind',c.k).eq('target',c.t).eq('slot',slot)
 }
 function wallpaper(c,src){
  const el=$(c.k==='saved'?'#saved-thread .saved-list':'#private-scroll');
  if(!el)return;
  el.classList.toggle('thread-wall',!!src);
  if(src)el.style.setProperty('--thread-photo','url("'+src+'")');
  else el.style.removeProperty('--thread-photo')
 }
 async function activate(c){
  if(visible)wallpaper(visible,'');
  visible=c;
  const rev=++wallRev;
  if(!c)return;
  const r=await query(c,'wall').maybeSingle();
  if(valid()&&rev===wallRev&&!r.error)wallpaper(c,jpeg(r.data?.photo))
 }
 function edit(c){
  const d=popup('Фото и фон чата','<p class="auth-note">Эти изменения видны только вам на ваших устройствах.</p><div class="picture-options"></div>');
  const list=d.querySelector('.picture-options');
  for(const slot of ['icon','wall']){
   const icon=slot==='icon',row=document.createElement('section');
   row.innerHTML='<button class="setting-row"><span class="picture-preview '+slot+'">'+sym('image')+'</span>'+(icon?'Фото чата':'Фон переписки')+'</button><button class="red-x" aria-label="Сбросить '+(icon?'фото':'фон')+'" hidden>'+line('close')+'</button>';
   list.append(row);
   const [pick,clear]=row.querySelectorAll('button'),sample=row.querySelector('span');
   let dirty=false;
   const show=src=>{sample.innerHTML=src?'<img alt="" src="'+src+'">':sym('image');clear.hidden=!src};
   if(icon)show(picture(c));
   else query(c,slot).maybeSingle().then(r=>{if(valid()&&!dirty&&d.open)show(jpeg(r.data?.photo))});
   async function write(file){
    if(!valid()||!d.open||pick.disabled)return;
    pick.disabled=clear.disabled=true;dirty=true;
    try{
     const src=file?await (icon?encodeAvatar(file):postImage(file)):'';
     if(!valid())return;
     const r=src?await db.from('nex_chat_pictures').upsert({actor,kind:c.k,target:c.t,slot,photo:src},{onConflict:'actor,kind,target,slot'}):await query(c,slot,true);
     if(!valid())return;
     if(r.error)throw r.error;
     show(src);
     if(icon){
      iconRev++;
      if(src)icons.set(key(c),src);else icons.delete(key(c));
      repaint()
     }else if(visible&&key(visible)===key(c)){wallRev++;wallpaper(c,src)}
     hint(src?'Сохранено':'Сброшено')
    }catch{if(valid())hint('Не удалось изменить фото. Попробуйте ещё раз.')}
    finally{pick.disabled=clear.disabled=false}
   }
   pick.onclick=()=>selectMedia(icon?'avatar':'wallpaper',write);
   clear.onclick=()=>write(null)
  }
 }
 const describe=entry=>entry?.note||(entry?.direct||entry?.grouped?preview(entry.direct||entry.grouped):'Сообщение недоступно');
 async function latest(){
  const rev=++summaryRev;
  const r=await db.from('nex_saved').select('note,created_at,has_photo').eq('actor',actor).order('created_at',{ascending:false}).limit(1);
  if(!valid()||r.error||rev!==summaryRev)return;
  summary=r.data?.[0];refresh()
 }
 function savedRow(){
  return {id:actor,action:'saved',title:'Избранное',by:'',photo:'<span class="person-avatar saved-icon">'+bookmark()+'</span>',badge:'',
   time:summary?.created_at||'',fallback:summary?(summary.note||'Сохранённое сообщение'):'Сообщения для себя'}
 }
 let revision=0,entries=[],draft='',attached='',pageLimit=50,more=false;
 const active=()=>valid()&&!!screen;
 function draw(bottom=false){
  const list=screen.querySelector('.saved-list'),filter=screen.querySelector('input').value.trim();
  const old=list.scrollHeight-list.scrollTop;
  const atEnd=old-list.clientHeight<70;
  list.replaceChildren();
  if(more){
   const older=document.createElement('button');older.className='history-page';older.textContent='Загрузить ещё';
   older.onclick=()=>{older.disabled=true;pageLimit+=50;load()};list.append(older)
  }
  let count=0;
  for(const entry of entries){
   const m=entry.direct||entry.grouped,body=describe(entry);
   if(filter&&!body.toLowerCase().includes(filter.toLowerCase()))continue;
   count++;
   const item=document.createElement('article');
   item.innerHTML='<small></small><div>'+(filter?highlighted(body,filter):rich(body))+'</div><button aria-label="Убрать из избранного">'+line('bin')+'</button>';
   item.querySelector('small').textContent=fullDate(entry.created_at)+' · '+(entry.note?'Вы':entry.dm?'Личный чат':'Группа или канал');
   item.querySelector(':scope > button').onclick=()=>{
    const check=popup('Убрать из избранного?','<button class="form-primary">'+(entry.note?'Удалить заметку':'Убрать из избранного')+'</button>');
    check.querySelector('.form-primary').onclick=async()=>{
     check.close();if(!active())return;
     const r=await db.from('nex_saved').delete().eq('id',entry.id).eq('actor',actor);
     if(!valid())return;
     if(r.error)hint('Не удалось удалить');else changed()
    }
   };
   if(entry.has_photo){
    const show=document.createElement('button');show.className='goto-saved';show.textContent='Открыть фото';
    show.onclick=async()=>{
     show.disabled=true;
     const r=await db.from('nex_saved').select('photo').eq('id',entry.id).maybeSingle();
     show.disabled=false;if(!active()||!show.isConnected)return;
     if(jpeg(r.data?.photo))lightbox([r.data.photo],0,entry.note==='Фотография'?'':entry.note);
     else hint('Фото недоступно')
    };item.append(show)
   }
   if(m){
    const go=document.createElement('button');go.className='goto-saved';go.textContent='К сообщению ›';item.append(go);
    go.onclick=()=>jump(entry.dm?'dm':'room',entry.dm?(m.sender_id===actor?m.recipient_id:m.sender_id):m.room_id,m.id)
   }
   list.append(item)
  }
  if(!count){
   const empty=document.createElement('p');empty.className='saved-empty';
   empty.textContent=filter?'Совпадений нет':'Отправьте себе заметку или фото. Чтобы сохранить сообщение из другого чата, зажмите его и выберите «В избранное».';
   list.append(empty)
  }
  list.scrollTop=bottom||atEnd?list.scrollHeight:list.scrollHeight-old
 }
 async function load(bottom=false){
  if(!active())return;
  const rev=++revision;
  const r=await db.from('nex_saved').select('id,note,dm,room_message,created_at,has_photo,direct:nex_messages(*),grouped:nex_room_messages(*)').eq('actor',actor).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(pageLimit+1);
  if(!active()||rev!==revision)return;
  if(r.error){screen.querySelector('.saved-list').textContent='Не удалось открыть избранное';return}
  more=r.data.length>pageLimit;entries=r.data.slice(0,pageLimit).reverse();
  summaryRev++;summary=entries.at(-1);refresh();draw(bottom)
 }
 function changed(){return screen?load():latest()}
 function open(){
  screen=$('#saved-thread');
  screen.innerHTML='<header class="chat-header"><button class="icon-btn back" data-nex="back" aria-label="К чатам">'+line('back')+'</button><button class="person-avatar saved-icon" aria-label="Фото и фон чата">'+bookmark()+'</button><div class="private-title"><strong>Избранное</strong><small>Сообщения для себя</small></div><button class="icon-btn saved-find" aria-label="Поиск по избранному">'+line('find')+'</button></header>'+
   '<div class="post-search" hidden><input type="search" placeholder="Поиск по избранному"><button class="icon-btn" aria-label="Закрыть поиск">'+line('close')+'</button></div>'+
   '<div class="saved-list private-scroll" aria-live="polite">Загрузка…</div>'+
   '<footer class="private-compose"><button class="pending-photo" hidden></button><form><button type="button" class="composer-tool" aria-label="Добавить фото">'+sym('image')+'</button><textarea rows="1" maxlength="4000" placeholder="Сообщение для себя" aria-label="Заметка"></textarea><button type="submit" class="send-btn" aria-label="Сохранить заметку">'+line('send')+'</button></form></footer>';
  const list=screen.querySelector('.saved-list'),form=screen.querySelector('form'),area=form.querySelector('textarea'),filter=screen.querySelector('input'),pending=screen.querySelector('.pending-photo'),send=form.querySelector('[type=submit]');
  const drawAttachment=()=>{pending.hidden=!attached;pending.innerHTML=attached?'<img alt="" src="'+attached+'"> Убрать фото '+line('close'):''};
  area.value=draft;drawAttachment();
  screen.querySelector('.saved-icon').onclick=()=>edit(saved);
  const search=()=>{filter.parentElement.hidden=!filter.parentElement.hidden;if(filter.parentElement.hidden){filter.value='';draw(true)}else filter.focus()};
  screen.querySelector('.saved-find').onclick=filter.nextElementSibling.onclick=search;
  filter.oninput=()=>draw(true);
  pending.onclick=()=>{attached='';drawAttachment()};
  area.onkeydown=e=>{if(flow.enter&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();form.requestSubmit()}};
  form.querySelector('[type=button]').onclick=()=>selectMedia('saved',async file=>{
   if(!form.isConnected)return;
   send.disabled=true;
   try{const photo=await postImage(file);if(active()&&form.isConnected){attached=photo;drawAttachment()}}
   catch{hint('Выберите другое фото')}finally{send.disabled=false}
  });
  form.onsubmit=async e=>{
   e.preventDefault();
   const note=area.value.trim(),photo=attached;
   if(!active()||(!note&&!photo)||send.disabled)return;
   send.disabled=true;
   const r=await db.from('nex_saved').insert({note:note||'Фотография',photo:photo||null});
   send.disabled=false;if(!valid())return;
   if(r.error){hint('Не удалось сохранить заметку');return}
   if(attached===photo)attached='';
   if(draft.trim()===note)draft='';
   if(!form.isConnected){changed();return}
   if(area.value.trim()===note)area.value='';
   drawAttachment();filter.value='';await load(true);list.scrollTop=list.scrollHeight
  };
  activate(saved);load(true)
 }
 function close(){
  activate(null);
  if(!screen)return;
  draft=flow.keepDrafts?screen.querySelector('textarea').value:'';
  if(!flow.keepDrafts)attached='';
  revision++;entries=[];pageLimit=50;screen.replaceChildren();screen=null
 }
 return {open,close,changed,loadIcons,activate,edit,photo,savedRow}
}
