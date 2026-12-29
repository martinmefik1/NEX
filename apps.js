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
