import {popup,lightbox} from './pulse.js?v=170';
import {hint} from './capture.js?v=170';
const escape=s=>String(s??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';');
const emphasis=s=>escape(s).replace(/(^|\s)(@(?:все|all|[a-z0-9_]{3,24}))(?=\s|$|[.,!?:])/gi,'$1<strong class="nx-mention">$2</strong>');
export function rich(s){
 const parts=String(s??'').split(/(\|\|[\s\S]+?\|\|)/g);
 return parts.map((p,i)=>{
  if(i%2)return '<button type="button" class="nx-spoiler" aria-label="Раскрыть фрагмент">'+escape(p.slice(2,-2))+'</button>';
  const re=/(?:https?:\/\/|www\.)[^\s<>"'«»]+|(?<![@\w.-])(?:[a-zа-яё0-9-]+\.)+(?:ru|com|net|рф|org|io|me|app|su|pro|рф|info|dev|site|online|xyz|moscow|by|kz|tv|gg|cloud)(?![\w-])(?:[/?#][^\s<>"'«»]*)?|\[\d{1,3}:[0-5]\d\]/giu;
  let out='',start=0;
  for(const a of p.matchAll(re)){
   out+=emphasis(p.slice(start,a.index));let url=a[0];start=a.index+url.length;
   if(url[0]==='['){const [m,sec]=url.slice(1,-1).split(':');out+='<button class="nx-time" data-second="'+(60*m+Number(sec))+'">'+url+'</button>';continue}
   url=url.replace(/[.,!?;:…\]}]+$/u,'');
   while(url.endsWith(')')&&url.split(')').length>url.split('(').length)url=url.slice(0,-1);
   try{
    const u=new URL(/^https?:\/\//i.test(url)?url:'https://'+url);
    if(!/^https?:$/.test(u.protocol)||!u.hostname)throw Error();
    const risk=!!(u.username||u.password||u.protocol==='http:'||/(^|\.)xn--|^[\d.]+$|^\[|(^|\.)(bit\.ly|tinyurl\.com|t\.co|clck\.ru)$/i.test(u.hostname)||/\.(exe|apk|msi|cmd|scr|bat|ps1)$/i.test(u.pathname)||/[\u202a-\u202e\u2066-\u2069\\]/.test(url));
    out+='<a dir="ltr" class="nx-url" target="_blank" rel="noopener noreferrer nofollow" href="'+escape(u.href)+'" '+(risk?'data-risk':'')+'>'+escape(url)+'</a>'
   }catch{out+=escape(url)}
   out+=escape(a[0].slice(url.length))
  }
  return out+emphasis(p.slice(start))
 }).join('')
}
document.addEventListener('click',e=>{
 const s=e.target.closest('.nx-spoiler');if(s){s.classList.toggle('open');s.ariaLabel=s.classList.contains('open')?'Скрыть':'Раскрыть фрагмент'}
 const a=e.target.closest('a[data-risk]');if(a&&!confirm('Проверьте адрес. Ссылка может скрывать настоящий сайт или вести на небезопасную загрузку.\n\nПерейти на '+new URL(a.href).hostname+'?'))e.preventDefault()
},true);
export const authorColor=id=>'hsl('+([...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)%360)+' 65% '+(document.body.classList.contains('dark')?72:35)+'%)';
export function scatter(row){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const rect=row.firstElementChild?.getBoundingClientRect();if(!rect||rect.bottom<0||rect.y>innerHeight)return;
 for(let i=0;i<30;i++){
  const p=document.createElement('i');p.className='nx-dust';document.body.append(p);
  p.style.left=rect.x+Math.random()*rect.width+'px';p.style.top=rect.y+Math.random()*rect.height+'px';
  const a=p.animate([{opacity:.85},{transform:'translate('+(Math.random()*70-35)+'px,-'+(12+Math.random()*65)+'px) scale(.1)',opacity:0}],{duration:280+Math.random()*260});a.onfinish=()=>p.remove()
 }
}
export function saveFile(blob,name){
 const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),40000)
}
// Uncompressed ZIP, so already compressed pictures do not need a second encoder.
function zip(files){
 const blocks=[],index=[];let offset=0,size=0;
 const words=(...v)=>new Uint8Array(v.flatMap(i=>typeof i==='number'?[i&255,i>>8&255]:[i[0]&255,i[0]>>8&255,i[0]>>16&255,i[0]>>>24]));
 const table=Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c});
 for(const [name,data] of files){
  let crc=-1;for(const b of data)crc=table[(crc^b)&255]^(crc>>>8);
  const n=new TextEncoder().encode(name),common=words(20,0,0,0,33,[~crc],[data.length],[data.length],n.length,0);
  const h=words([0x04034b50]),z=words([0x02014b50],20),f=words(0,0,0,[0],[offset]);
  blocks.push(h,common,n,data);index.push(z,common,f,n);size+=z.length+common.length+f.length+n.length;offset+=h.length+common.length+n.length+data.length
 }
 return new Blob([...blocks,...index,words([0x06054b50],0,0,files.length,files.length,[size],[offset],0)],{type:'application/zip'})
}
export function album(first,src,load,caption){
 let items=[first],current=first,seq=0;
 const d=lightbox([src]),img=d.querySelector('img'),bar=d.querySelector('.enlarged div'),selected=new Map();
 const [prev,next]=bar.querySelectorAll('button'),controls=document.createElement('div');controls.className='nx-toolbar';d.classList.add('nx-album');
 controls.innerHTML='<button>Выбрать</button><button>Скачать</button>';d.querySelector('header').prepend(controls);
 const [pick,download]=controls.children;
 const desc=document.createElement('p');desc.className='viewer-caption';bar.after(desc);
 const draw=()=>{
  bar.hidden=items.length<2;bar.querySelector('span').textContent=(items.indexOf(current)+1)+' / '+items.length;
  desc.textContent=caption(current);pick.textContent=selected.has(current.id)?'✓ Убрать':'Выбрать';download.textContent=selected.size?'ZIP · '+selected.size:'Скачать'
 };
 pick.onclick=()=>{if(selected.has(current.id))selected.delete(current.id);else if(selected.size<40)selected.set(current.id,current);else hint('До 40 фото за раз');draw()};
 download.onclick=async()=>{
  download.disabled=true;const entries=[];let size=0;
  try{
   const chosen=selected.size?[...selected.values()]:[current];
   for(const a of chosen){
    const blob=await (await fetch(await load(a))).blob();if(!d.open)return;
    const name='NEX-'+(entries.length+1)+'.'+(blob.type.split('/')[1]||'jpg');
    if(chosen.length===1)return saveFile(blob,name);
    if((size+=blob.size)>100000000)return hint('Выберите до 100 МБ за раз');
    entries.push([name,new Uint8Array(await blob.arrayBuffer())])
   } saveFile(zip(entries),'NEX-photos.zip')
  }catch{hint('Не удалось скачать фотографии')}finally{download.disabled=false}
 };
 d.setItems=list=>{const match=list.find(a=>a.id===current.id);if(match){current=match;items=list;draw()}};
 const move=async dir=>{
  const id=++seq;current=items[(items.indexOf(current)+dir+items.length)%items.length];d.resetZoom();draw();img.removeAttribute('src');img.alt='Загрузка…';
  try{const url=await load(current);if(seq===id)img.src=url}catch{if(seq===id)img.alt='Ошибка загрузки'}
 };
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);d.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)};
 draw();return d
}
export async function cutSticker(file){
 const img=new Image(),url=URL.createObjectURL(file);img.src=url;
 try{await img.decode()}finally{URL.revokeObjectURL(url)}
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),k=512/Math.max(img.width,img.height);
 const w=canvas.width=Math.max(1,Math.round(img.width*k)),h=canvas.height=Math.max(1,Math.round(img.height*k));ctx.drawImage(img,0,0,w,h);
 const pixels=ctx.getImageData(0,0,w,h),a=pixels.data;
 // Flood from each edge using the nearest sampled corner or border colour.
 const seeds=[0,w-1,w*(h-1),w*h-1,Math.floor(w/2),Math.floor(h/2)*w],colors=seeds.map(i=>a.slice(i*4,i*4+3)),seen=new Uint8Array(w*h),stack=[];
 for(let i=0;i<w;i++)stack.push(i,(h-1)*w+i);for(let i=0;i<h;i++)stack.push(i*w,i*w+w-1);
 let n=0;
 while(stack.length){
  const i=stack.pop();if(i<0||i>=seen.length||seen[i])continue;seen[i]=1;
  const j=i*4;
  if(!colors.some(c=>(a[j]-c[0])**2+(a[j+1]-c[1])**2+(a[j+2]-c[2])**2<3100))continue;
  n++;a[j+3]=0;stack.push(i-w,i+w);if(i%w)stack.push(i-1);if(i%w<w-1)stack.push(i+1)
 }
 if(n>w*h*.96)throw Error();ctx.putImageData(pixels,0,0);
 const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));return new File([blob],'sticker.png',{type:'image/png'})
}
const defaults={accent:'#6090ff',panel:'#171d2d',in:'#273144',out:'#315a80',alpha:94,radius:20,font:0,animated:false,night:false,start:21,end:8,icons:0};
const key='nex.design17';
const get=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
function clean(data){
 const c={...defaults};
 for(const n of ['accent','panel','in','out'])if(/^#[a-f\d]{6}$/i.test(data[n]))c[n]=data[n];
 for(const [n,min,max] of [['alpha',35,100],['radius',0,30],['start',0,23],['end',0,23],['font',0,3],['icons',0,2]])if(Number.isInteger(+data[n])&&+data[n]>=min&&+data[n]<=max)c[n]=+data[n];
 for(const n of ['animated','night'])c[n]=data[n]===true;return c
}
const ink=c=>[1,3,5].reduce((a,i)=>a+parseInt(c.slice(i,i+2),16)*[0,.299,0,.587,0,.114][i],0)>156?'#101622':'#ffffff';
let active='';
function paint(){
 const d=get(),h=new Date().getHours(),style=document.querySelector('#theme17')||document.createElement('style');style.id='theme17';
 const c=d&&clean(d);
 const show=c&&(!c.night||(c.start>c.end?h>=c.start||h<c.end:h>=c.start&&h<c.end));
 const next=show?JSON.stringify(c):'';if(active===next)return;active=next;style.textContent='';document.body.classList.toggle('nx-animated',!!(show&&c.animated));if(!show)return;
 const font=['system-ui','Georgia,serif','ui-rounded,system-ui','ui-monospace,monospace'][c.font];
 style.textContent='body{--accent:'+c.accent+'!important;--accent-solid:'+c.accent+'!important;--panel:'+c.panel+'!important;--text:'+ink(c.panel)+'!important}body,body button,body input,body textarea{font-family:'+font+'!important}'+
 ['in','out'].map((n,i)=>'#private-messages .private-msg'+(i?'.out':':not(.out)')+' .private-bubble:not(.sticker-bubble):not(:has(.round-shell)){background:'+c[n]+Math.round(c.alpha*2.55).toString(16).padStart(2,'0')+'!important;color:'+ink(c[n])+';border-radius:'+c.radius+'px!important}').join('')+
 (c.icons?'body .icon-btn svg,body .settings-glyph svg,body .mobile-nav svg{stroke-width:'+(c.icons===1?'1.25':'2.5')+'!important;stroke-linecap:'+(c.icons===1?'square':'round')+'!important}':'');
 document.head.append(style)
}
export function themeEditor(marks){
 const d=popup('Конструктор тем','<div class="nx-fields"><label>Реакция двойным нажатием<select name="reaction">'+marks.map(m=>'<option>'+m+'</option>').join('')+'</select></label><p>Чтобы спрятать часть текста, поставьте || с двух сторон фрагмента.</p><div class="nx-sample"><span>Привет</span><span>На связи</span></div>'+
 [['accent','Акцент'],['panel','Панели'],['in','Входящие'],['out','Исходящие'],['alpha','Плотность фона',35,100],['radius','Скругление',0,30],['start','Начало · час',0,23],['end','Конец · час',0,23]].map(([k,l,min,max])=>'<label class="nx-knob">'+l+'<input name="'+k+'" '+(max?'type="range" min="'+min+'" max="'+max+'"':'type="color"')+'><output></output></label>').join('')+
 '<label>Шрифт<select name="font"><option>Системный</option><option>Georgia</option><option>Округлый</option><option>Моноширинный</option></select></label><label>Иконки<select name="icons"><option>Стандартные</option><option>Тонкие</option><option>Жирные</option></select></label><label><input type="checkbox" name="animated"> Движение фона</label><label><input type="checkbox" name="night"> Включать тему по часам</label><button class="form-primary">Применить</button><button class="form-alt">Скопировать ссылку на тему</button><button class="form-alt">Вернуть стандартное оформление</button></div>');
 const c=clean(get()||defaults),q=n=>d.querySelector('[name="'+n+'"]');
 q('reaction').value=localStorage.getItem('nex.reaction')||marks[0];q('reaction').onchange=()=>localStorage.setItem('nex.reaction',q('reaction').value);
 const preview=()=>d.querySelectorAll('.nx-sample span').forEach((el,i)=>{const a=c[i?'out':'in'];Object.assign(el.style,{background:a,color:ink(a),borderRadius:c.radius+'px',opacity:c.alpha/100})});
 for(const [n,v] of Object.entries(c)){
  const el=q(n);if(el.type==='checkbox')el.checked=v;else if(el.tagName==='SELECT')el.selectedIndex=v;else el.value=v;
  el.oninput=()=>{c[n]=el.type==='checkbox'?el.checked:el.tagName==='SELECT'?el.selectedIndex:el.type==='color'?el.value:+el.value;if(el.type==='range')el.nextElementSibling.textContent=el.value;preview()};el.oninput()
 }
 const [apply,copy,reset]=d.querySelectorAll('.nx-fields button');
 apply.onclick=()=>{localStorage.setItem(key,JSON.stringify(c));paint();d.close()};
 reset.onclick=()=>{localStorage.removeItem(key);paint();d.close()};
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'?design='+encodeURIComponent(JSON.stringify(c)));hint('Ссылка скопирована')}catch{hint('Нет доступа к буферу обмена')}}
}
export function themeLink(){
 paint();setInterval(paint,30000);
 const s=new URL(location.href),value=s.searchParams.get('design');
 if(value)try{const c=clean(JSON.parse(value));s.searchParams.delete('design');history.replaceState(null,'',s);if(confirm('Применить тему NEX на этом устройстве?')){localStorage.setItem(key,JSON.stringify(c));paint()}}catch{}
}
