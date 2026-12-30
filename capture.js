import {cameraTools} from './effects.js?v=180';
import {attachMenu} from './pulse.js?v=180';
// Every permission starts with a deliberate tap. The native picker hands over selected files only.
const paths={
 image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 16l5-5 5 5 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 file:'M6 2h8l5 5v15H5V2zM13 2v6h6M9 13h6M9 17h4',
 video:'M3 6h12v12H3zM15 10l6-3v10l-6-3',
 flip:'M3 11a9 9 0 0 1 16-5l2 3M21 4v5h-5M21 13a9 9 0 0 1-16 5l-2-3M3 20v-5h5',
 close:'M6 6l12 12M6 18 18 6',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M10 19h4',
 pc:'M2 4h20v13H2zM12 17v4M7 21h10',globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18'
};
export const sym=name=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
const stop=s=>s?.getTracks().forEach(t=>t.stop());
let toastTimer;
export function hint(message){
 const top=document.querySelector('dialog:modal:last-of-type')||[...document.querySelectorAll('dialog:modal')].at(-1)||document.body;
 let node=document.getElementById('float-hint');
 if(!node){node=document.createElement('div');node.id='float-hint';node.setAttribute('role','status')}
 top.append(node);node.textContent=message;node.hidden=false;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{node.hidden=true;node.remove()},2600)
}
export function deviceInfo(agent){
 const u=agent??navigator.userAgent,ipad=/iPad/.test(u)||(/Macintosh/.test(u)&&agent==null&&navigator.maxTouchPoints>1);
 const platform=ipad?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Macintosh/.test(u)?'Mac':/CrOS/.test(u)?'ChromeOS':/Linux/.test(u)?'Linux':'Устройство';
 const browser=[['Яндекс Браузер',/YaBrowser/],['Edge',/Edg(?:iOS|A)?\//],['Firefox',/Firefox|FxiOS/],['Opera',/OPR\//],['Samsung Internet',/SamsungBrowser/],['Chrome',/Chrome|CriOS/],['Safari',/Safari/]].find(x=>x[1].test(u))?.[0]||'Браузер';
 const standalone=agent==null&&(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
 return {platform,browser:standalone?'NEX · PWA':browser,icon:sym(['iPhone','iPad','Android'].includes(platform)?'phone':'pc')}
}
export const recorderOptions=video=>{
 const list=video?['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']:['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'];
 const mimeType=list.find(x=>MediaRecorder.isTypeSupported(x));
 return {...(mimeType?{mimeType}:{}),audioBitsPerSecond:64000,...(video?{videoBitsPerSecond:1750000}:{})}
};
function draw(ctx,video,round=false){
 const {width:w,height:h}=ctx.canvas,{videoWidth:vw,videoHeight:vh}=video;
 if(!vw||!vh||video.readyState<2)return;
 // On a tall phone the camera fills the viewport. Save precisely the square
 // inside the circle guide, including the zoom of object-fit:cover.
 let scale=Math.max(w/vw,h/vh);
 if(round&&video.clientWidth&&video.clientHeight&&matchMedia('(max-width:700px)').matches){
  const cover=Math.max(video.clientWidth/vw,video.clientHeight/vh);
  scale=cover*w/Math.min(video.clientWidth,video.clientHeight)
 }
 const sw=Math.min(vw,w/scale),sh=Math.min(vh,h/scale);
 ctx.drawImage(video,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,w,h)
}
// One output track stays attached to MediaRecorder while the input camera changes.
export async function lens(view,flip,kind,onLock=()=>{},onFail=()=>{}){
 let tools,camera,audio,output,disposed=false,facing=kind==='photo'?'environment':'user',frame,changing=false;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 canvas.width=kind==='photo'?1080:kind==='round'?480:540;canvas.height=kind==='round'?480:kind==='photo'?1440:960;
 const cleanup=()=>{tools?.close();disposed=true;cancelAnimationFrame(frame);stop(output);stop(camera);stop(audio);view.srcObject=null;flip.onclick=null};
 async function open(want,first){
  const stream=await navigator.mediaDevices.getUserMedia({audio:first&&kind!=='photo',video:{facingMode:{ideal:want},width:{ideal:kind==='round'?640:1280},height:{ideal:kind==='round'?640:960},frameRate:{ideal:24}}});
  if(disposed){stop(stream);throw Error('closed')}
  if(first)audio=new MediaStream(stream.getAudioTracks());
  camera=new MediaStream(stream.getVideoTracks());
  facing=camera.getVideoTracks()[0].getSettings?.().facingMode||want;
  view.classList.toggle('mirror',facing==='user');view.muted=true;view.playsInline=true;view.srcObject=camera;
  await view.play();tools?.sync();
  if(disposed)throw Error('closed')
 }
 try{
  flip.disabled=true;await open(facing,true);tools=cameraTools(view,flip,()=>camera.getVideoTracks()[0],kind,hint);
  if(kind!=='photo'){
   let last=-50;
   const step=now=>{if(disposed)return;if(now-last>=39){tools.draw(ctx,c=>draw(c,view,kind==='round'));last=now-(now-last)%41}frame=requestAnimationFrame(step)};
   step(performance.now());
   output=canvas.captureStream(24);
   for(const track of audio.getAudioTracks())output.addTrack(track)
  }
  flip.disabled=false;
  flip.onclick=async()=>{
   if(disposed||changing)return;onLock();changing=flip.disabled=true;
   const last=facing,want=last==='user'?'environment':'user';
   stop(camera);
   try{await open(want,false);if(facing!==want)hint('Вторая камера недоступна')}
   catch{if(!disposed)try{stop(camera);await open(last,false);hint('Не удалось сменить камеру')}catch{if(!disposed){cleanup();onFail()}}}
   finally{changing=flip.disabled=false}
  };
  return {stream:output,close:cleanup,snapshot:()=>new Promise(resolve=>{tools.draw(ctx,c=>draw(c,view));canvas.toBlob(resolve,'image/jpeg',.9)})}
 }catch(e){cleanup();throw e}
}
// Some WebKit sessions cannot dereference a blob URL after the native picker closes.
// Only read the file again on failure, and never attach it to a different preview.
export function readPhotoData(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=reader.onabort=()=>reject(reader.error||Error('Photo unavailable'));
  reader.readAsDataURL(file)
 })
}
export async function decodePhoto(image,file,url){
 image.src=url;
 try{await image.decode()}
 catch{image.src=await readPhotoData(file);await image.decode()}
}
let activeSelection=null;
const recent=[];
export function forgetMedia(){closePicker();recent.length=0}
function remember(files){
 for(const file of files.slice().reverse()){
  if(!file.size||file.size>52428800||!/^image\/(jpeg|webp|png|gif|heic|avif)|^video\/(mp4|webm|quicktime)/i.test(file.type))continue;
  const ix=recent.findIndex(x=>x===file||x.name===file.name&&x.lastModified===file.lastModified&&x.size===file.size);
  if(ix>=0)recent.splice(ix,1);
  recent.unshift(file)
 }

}
function cropper(area,kind,accept){
 const img=area.querySelector('img'),circle=kind==='avatar'||kind==='room';
 const ratio=circle?1:kind==='cover'?3.3:Math.min(2,Math.max(.4,innerWidth/innerHeight));
 area.classList.add('framing');if(circle)area.classList.add('circle-mask');
 area.style.setProperty('--ratio',ratio);
 area.insertAdjacentHTML('afterend','<label class="frame-controls"><span>−</span><input aria-label="Масштаб" type="range" min="1" max="4" step=".01" value="1"><span>＋</span></label><p class="frame-guide">Перетащите фото и выберите масштаб</p>');
 const zoom=area.nextElementSibling.querySelector('input');img.draggable=false;
 let x=0,y=0,w,h,drag;
 const fit=()=>{
  if(!img.naturalWidth||!area.clientWidth)return;
  const z=Math.max(area.clientWidth/img.naturalWidth,area.clientHeight/img.naturalHeight)*zoom.value;
  w=img.naturalWidth*z;h=img.naturalHeight*z;
  const clamp=(a,b)=>Math.max(-b,Math.min(a,b));
  x=clamp(x,(w-area.clientWidth)/2);y=clamp(y,(h-area.clientHeight)/2);
  Object.assign(img.style,{width:w+'px',height:h+'px',transform:'translate(-50%,-50%) translate('+x+'px,'+y+'px)'});
  accept.disabled=false
 };
 accept.disabled=true;
 img.onload=fit;if(img.complete)fit();
 zoom.oninput=fit;
 const observer=new ResizeObserver(fit);observer.observe(area);
 area.onpointerdown=e=>{if(!e.isPrimary)return;drag=[e.clientX-x,e.clientY-y];area.setPointerCapture(e.pointerId)};
 area.onpointermove=e=>{if(!e.isPrimary||!drag)return;x=e.clientX-drag[0];y=e.clientY-drag[1];fit()};
 area.onlostpointercapture=()=>drag=null;
 return {dispose:()=>observer.disconnect(),save:async()=>{
  if(!w)throw Error('empty');
  const scale=img.naturalWidth/w,sw=area.clientWidth*scale,sh=area.clientHeight*scale;
  const canvas=document.createElement('canvas'),factor=Math.min(1,(circle?(kind==='avatar'?1600:800):1920)/Math.max(sw,sh));
  canvas.width=Math.max(1,Math.round(sw*factor));canvas.height=Math.max(1,Math.round(sh*factor));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,(img.naturalWidth-sw)/2-x*scale,(img.naturalHeight-sh)/2-y*scale,sw,sh,0,0,canvas.width,canvas.height);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.94));if(!blob)throw Error('canvas');
  return new File([blob],'NEX.jpg',{type:blob.type})
 }}
}
export function closePicker(){activeSelection?.()}
export function selectMedia(kind,done){
 closePicker();
 const dlg=document.createElement('dialog');dlg.className='media-picker';document.body.append(dlg);
 let thumbnails,resource,recording,disconnected=false,tick,preview,attempt=0,editor;
 const tiles=[];
 const reset=()=>{
  attempt++;thumbnails?.disconnect();clearInterval(tick);editor?.dispose();editor=null;tiles.splice(0).forEach(url=>URL.revokeObjectURL(url));
  if(recording){recording.onstop=null;if(recording.state!=='inactive')recording.stop();recording=null}
  resource?.close();resource=null;if(preview)URL.revokeObjectURL(preview);preview=null;
 };
 const close=()=>{if(disconnected)return;disconnected=true;reset();dlg.close();dlg.remove();activeSelection=null};
 activeSelection=close;dlg.oncancel=e=>{e.preventDefault();close()};
 // Dismiss explicitly. File-picker dismissal on iOS may also dispatch a backdrop tap.
 const head=title=>'<div class="picker-head"><strong>'+title+'</strong><button type="button" class="picker-close" aria-label="Закрыть">'+sym('close')+'</button></div>';
 function screen(html,mode='menu'){
  reset();dlg.dataset.mode=mode;dlg.innerHTML='<section>'+html+'</section>';dlg.querySelector('.picker-close').onclick=close
 }
 function confirm(file,how){
  if(disconnected||!file)return;
  if(!file.size||file.size>52428800){menu();hint('Выберите файл до 50 МБ');return}
  screen(head('Предпросмотр')+'<div class="media-preview"></div><div class="clip-meta"><strong dir="auto"></strong><small></small></div><div class="picker-buttons"><button type="button">Заменить</button><button type="button" class="form-primary">'+(kind==='chat'?'Отправить':'Выбрать')+'</button></div>','preview');
  const area=dlg.querySelector('.media-preview');
  if(how==='image'||how==='video'){
   const el=document.createElement(how==='video'?'video':'img');el.src=preview=URL.createObjectURL(file);
   el.controls=true;el.playsInline=true;area.append(el);
   let retried=false;
   el.onerror=async()=>{
    if(!el.isConnected)return;
    if(!retried&&how==='image'){
     retried=true;
     try{
      const data=await readPhotoData(file);
      if(el.isConnected)el.src=data;
      return
     }catch{if(!el.isConnected)return}
    }
    if(kind==='chat'){how='file';area.innerHTML=sym('file')}else{menu();hint('Не удалось открыть этот файл')}}
  }else area.innerHTML=sym('file');
  dlg.querySelector('.clip-meta strong').textContent=file.name;
  dlg.querySelector('.clip-meta small').textContent=file.size<1048576?Math.ceil(file.size/1024)+' КБ':(file.size/1048576).toFixed(1)+' МБ';
  const [back,accept]=dlg.querySelectorAll('.picker-buttons button');back.onclick=menu;
  if(how==='image'&&['avatar','cover','room','wallpaper'].includes(kind)){
   editor=cropper(area,kind,accept);dlg.querySelector('.clip-meta').hidden=true;
   dlg.querySelector('.picker-head strong').textContent='Выберите кадр'
  }
  if(how==='video'&&kind==='story'){
   const v=area.querySelector('video');
   v.onloadedmetadata=()=>{if(Number.isFinite(v.duration)&&v.duration>61){menu();hint('Видео для истории должно быть до 60 секунд')}}
  }
  if(kind==='chat'&&how==='image'){
   dlg.querySelector('.picker-buttons').insertAdjacentHTML('beforebegin','<div class="caption-panel"><textarea maxlength="4000" rows="2" placeholder="Добавить подпись…" aria-label="Подпись"></textarea><label class="blur-toggle"><input type="checkbox">Скрыть фото и подпись</label></div>');
   dlg.querySelector('.blur-toggle input').onchange=e=>area.classList.toggle('obscured',e.target.checked);
   area.onclick=()=>{if(area.classList.contains('obscured'))dlg.querySelector('.blur-toggle input').click()}
  }
  if(kind==='chat'&&['image','video'].includes(how)){
   const wrap=dlg.querySelector('.picker-buttons');
   wrap.insertAdjacentHTML('beforebegin','<select class="nx-mode" aria-label="Как отправить">'+(how==='image'?'<option value="">Обычное фото</option><option value="once">Одноразовое фото без подписи</option><option value="sticker">Вырезать стикер из фото</option>':'<option value="">Видео</option><option value="round">Видеокружок</option>')+'</select>');
   dlg.querySelector('.nx-mode').onchange=e=>{const panel=dlg.querySelector('.caption-panel');if(panel)panel.hidden=!!e.target.value;area.classList.remove('obscured');const b=dlg.querySelector('.blur-toggle input');if(b)b.checked=false}
  }
  const go=async opt=>{
   if(disconnected||accept.disabled)return;
   if(editor){
    const seq=attempt;accept.disabled=true;
    try{file=await editor.save()}catch{accept.disabled=false;hint('Не удалось сохранить кадр');return}
    if(disconnected||seq!==attempt)return
   }
   const caption=dlg.querySelector('textarea')?.value.trim()||'';
   const hidden=!!(opt?.hidden||dlg.querySelector('.blur-toggle input')?.checked);
   const mode=dlg.querySelector('.nx-mode')?.value;
   if(mode&&(opt?.due||opt?.hidden||opt?.silent)){hint('Для этого режима используйте обычную отправку');return}
   close();done(file,how,{caption,hidden,round:mode==='round',once:mode==='once',sticker:mode==='sticker',due:opt?.due,silent:opt?.silent})
  };
  if(kind==='chat')attachMenu(accept,go,how==='image');
  accept.onclick=()=>go()
 }
 async function shoot(video){
  screen(head(video?'Видеоистория':'Снять фото')+'<video autoplay muted playsinline></video><span class="shot-clock"></span><div class="shutter-row"><button type="button" class="shot-back">Назад</button><button type="button" class="shutter" aria-label="'+(video?'Записать видео':'Сделать фото')+'" disabled></button><button type="button" class="shot-flip" aria-label="Сменить камеру">'+sym('flip')+'</button></div>','camera');
  const session=attempt,trigger=dlg.querySelector('.shutter'),clock=dlg.querySelector('.shot-clock');
  dlg.querySelector('.shot-back').onclick=menu;
  const fail=()=>{if(disconnected||session!==attempt)return;menu();hint('Проверьте разрешения камеры и микрофона')};
  try{
   if(video&&!window.MediaRecorder)throw Error('media');
   const cam=await lens(dlg.querySelector('video'),dlg.querySelector('.shot-flip'),video?'story':'photo',undefined,fail);
   if(disconnected||session!==attempt){cam.close();return}
   resource=cam;trigger.disabled=false;
   trigger.onclick=async()=>{
    if(!video){
     trigger.disabled=true;const blob=await cam.snapshot();if(disconnected||session!==attempt)return;
     if(!blob){fail();return}const shot=new File([blob],'NEX.jpg',{type:blob.type});remember([shot]);confirm(shot,'image');return
    }
    if(recording){trigger.disabled=true;if(recording.state==='recording')recording.stop();return}
    try{
     const parts=[],start=Date.now(),rec=recording=new MediaRecorder(cam.stream,recorderOptions(true));
     rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
     rec.onerror=fail;
     rec.onstop=()=>{
      if(disconnected||session!==attempt)return;
      const type=(rec.mimeType||parts[0]?.type||'video/mp4').split(';')[0];
      const movie=new File(parts,['NEX-story',type==='video/mp4'?'mp4':'webm'].join('.'),{type});remember([movie]);confirm(movie,'video')
     };
     rec.start(500);trigger.classList.add('rolling');trigger.ariaLabel='Остановить запись';
     clock.textContent='0:00 / 1:00';tick=setInterval(()=>{
      const seconds=Math.floor((Date.now()-start)/1000);
      clock.textContent='0:'+String(seconds).padStart(2,'0')+' / 1:00';
      if(seconds>=60){clearInterval(tick);if(rec.state==='recording')rec.stop()}
     },250)
    }catch{fail()}
   }
  }catch{fail()}
 }
 function menu(){
  const entries=[['image','Галерея'],['camera','Камера']];
  if(kind==='chat')entries.push(['file','Файл']);
  if(kind==='story')entries.push(['video','Снять видео']);
  const clips=kind==='story'||kind==='chat';
  const list=recent.filter(f=>clips||f.type.startsWith('image/'));
  screen(head('Недавние')+'<div class="recent-grid"><button type="button" class="tile add-media">'+sym('image')+'<span>Выбрать '+(clips?'фото и видео':'фото')+'</span></button><button type="button" class="tile snap-media">'+sym('camera')+'Снять</button></div><p>'+(list.length?'Фото и видео, выбранные в этом сеансе.':'В «Галерее» выберите фото'+(kind==='story'?' или видео':'')+'. Здесь появятся только выбранные вами файлы.')+'</p><div class="media-dock">'+entries.map(([key,title])=>'<button type="button" data-pick="'+key+'">'+sym(key)+title+'</button>').join('')+'</div>');
  const grid=dlg.querySelector('.recent-grid');
  function choose(button,action){
   if(action==='camera'||action==='video'){button.onclick=()=>shoot(action==='video');return}
   // The file control receives the physical tap. WebKit anchors its popover to this persistent element.
   const label=document.createElement('label');
   label.className=button.className+' device-picker';if(button.dataset.pick)label.dataset.pick=action;
   label.innerHTML=button.innerHTML;button.replaceWith(label);
   const input=document.createElement('input');input.type='file';input.setAttribute('aria-label',label.textContent);
   if(action==='image'){input.accept=clips?'image/*,video/mp4,video/webm,video/quicktime':'image/*';input.multiple=true}
   label.append(input);
   input.onchange=()=>{
    const files=[...input.files];if(!files.length||!grid.isConnected)return;
    if(action==='file'){confirm(files[0],action);return}
    if(files.some(f=>!f.size||f.size>52428800||(!f.type.startsWith('image/')&&!(clips&&['video/webm','video/quicktime','video/mp4'].includes(f.type))))){input.value='';hint('Выберите фото или поддерживаемое видео до 50 МБ');return}
    remember(files);
    if(files.length===1)confirm(files[0],files[0].type.startsWith('video/')?'video':'image');
    else {menu();hint('Нажмите на нужное фото или видео')}
   };
   input.addEventListener('cancel',()=>{input.value=''})
  }
  for(const button of dlg.querySelectorAll('[data-pick]'))choose(button,button.dataset.pick);
  choose(grid.firstElementChild,'image');grid.lastElementChild.onclick=()=>shoot(false);
  if(kind==='chat'){
   const geo=document.createElement('button');geo.type='button';geo.className='share-geo';
   geo.textContent='Поделиться геопозицией';geo.onclick=()=>{close();done(null,'location',{})};
   dlg.querySelector('.media-dock').after(geo)
  }
  thumbnails=new IntersectionObserver(entries=>{
   for(const hit of entries)if(hit.isIntersecting){
    const el=hit.target;thumbnails.unobserve(el);el.src=el.dataset.url
   }
  },{root:grid,rootMargin:'160px'});
  for(const file of list){
   const video=file.type.startsWith('video/'),url=URL.createObjectURL(file);tiles.push(url);
   const b=document.createElement('button');b.type='button';b.className='tile thumb';b.ariaLabel=file.name;
   b.innerHTML=(video?'<video playsinline muted preload="metadata"></video><b>▶</b>':'<img alt="" loading="lazy" decoding="async">')+'<i></i>';
   b.firstChild.dataset.url=url+(video?'#t=0.01':'');thumbnails.observe(b.firstChild);
   b.onclick=()=>confirm(file,video?'video':'image');grid.append(b)
  }
 }
 menu();dlg.showModal()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&document.querySelector('.media-picker[data-mode=camera]'))closePicker()});
window.addEventListener('pagehide',closePicker);
