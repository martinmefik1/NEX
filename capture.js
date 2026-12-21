import {attachMenu} from './pulse.js?v=120';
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
export function deviceInfo(){
 const u=navigator.userAgent,ipad=/iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1);
 const platform=ipad?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Macintosh/.test(u)?'Mac':/CrOS/.test(u)?'ChromeOS':/Linux/.test(u)?'Linux':'Устройство';
 const browser=[['Яндекс Браузер',/YaBrowser/],['Edge',/Edg(?:iOS|A)?\//],['Firefox',/Firefox|FxiOS/],['Opera',/OPR\//],['Samsung Internet',/SamsungBrowser/],['Chrome',/Chrome|CriOS/],['Safari',/Safari/]].find(x=>x[1].test(u))?.[0]||'Браузер';
 const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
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
 let camera,audio,output,disposed=false,facing=kind==='photo'?'environment':'user',frame,changing=false;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 canvas.width=kind==='photo'?1080:540;canvas.height=kind==='round'?540:kind==='photo'?1440:960;
 const cleanup=()=>{disposed=true;cancelAnimationFrame(frame);stop(output);stop(camera);stop(audio);view.srcObject=null;flip.onclick=null};
 async function open(want,first){
  const stream=await navigator.mediaDevices.getUserMedia({audio:first&&kind!=='photo',video:{facingMode:{ideal:want},width:{ideal:1280},height:{ideal:960},frameRate:{ideal:24}}});
  if(disposed){stop(stream);throw Error('closed')}
  if(first)audio=new MediaStream(stream.getAudioTracks());
  camera=new MediaStream(stream.getVideoTracks());
  facing=camera.getVideoTracks()[0].getSettings?.().facingMode||want;
  view.classList.toggle('mirror',facing==='user');view.muted=true;view.playsInline=true;view.srcObject=camera;
  await view.play();
  if(disposed)throw Error('closed')
 }
 try{
  flip.disabled=true;await open(facing,true);
  if(kind!=='photo'){
   const step=()=>{if(disposed)return;draw(ctx,view,kind==='round');frame=requestAnimationFrame(step)};
   step();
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
  return {stream:output,close:cleanup,snapshot:()=>new Promise(resolve=>{draw(ctx,view);canvas.toBlob(resolve,'image/jpeg',.9)})}
 }catch(e){cleanup();throw e}
}
let activeSelection=null;
export function closePicker(){activeSelection?.()}
export function selectMedia(kind,done){
 closePicker();
 const dlg=document.createElement('dialog');dlg.className='media-picker';document.body.append(dlg);
 let resource,recording,disconnected=false,tick,preview,attempt=0;
 const reset=()=>{
  attempt++;clearInterval(tick);
  if(recording){recording.onstop=null;if(recording.state!=='inactive')recording.stop();recording=null}
  resource?.close();resource=null;if(preview)URL.revokeObjectURL(preview);preview=null;
 };
 const close=()=>{if(disconnected)return;disconnected=true;reset();dlg.close();dlg.remove();activeSelection=null};
 activeSelection=close;dlg.oncancel=e=>{e.preventDefault();close()};
 dlg.onclick=e=>{if(e.target===dlg)close()};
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
   el.onerror=()=>{if(!el.isConnected)return;if(kind==='chat'){how='file';area.innerHTML=sym('file')}else{menu();hint('Не удалось открыть этот файл')}}
  }else area.innerHTML=sym('file');
  dlg.querySelector('.clip-meta strong').textContent=file.name;
  dlg.querySelector('.clip-meta small').textContent=file.size<1048576?Math.ceil(file.size/1024)+' КБ':(file.size/1048576).toFixed(1)+' МБ';
  const [back,accept]=dlg.querySelectorAll('.picker-buttons button');back.onclick=menu;
  if(kind==='chat'&&how==='image'){
   dlg.querySelector('.picker-buttons').insertAdjacentHTML('beforebegin','<div class="caption-panel"><textarea maxlength="4000" rows="2" placeholder="Добавить подпись…" aria-label="Подпись"></textarea><label class="blur-toggle"><input type="checkbox">Скрыть фото и подпись</label></div>');
   dlg.querySelector('.blur-toggle input').onchange=e=>area.classList.toggle('obscured',e.target.checked);
   area.onclick=()=>{if(area.classList.contains('obscured'))dlg.querySelector('.blur-toggle input').click()}
  }
  const go=opt=>{
   const caption=dlg.querySelector('textarea')?.value.trim()||'';
   const hidden=!!(opt?.hidden||dlg.querySelector('.blur-toggle input')?.checked);
   close();done(file,how,{caption,hidden,due:opt?.due})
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
     if(!blob){fail();return}confirm(new File([blob],'NEX.jpg',{type:blob.type}),'image');return
    }
    if(recording){trigger.disabled=true;if(recording.state==='recording')recording.stop();return}
    try{
     const parts=[],start=Date.now(),rec=recording=new MediaRecorder(cam.stream,recorderOptions(true));
     rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
     rec.onerror=fail;
     rec.onstop=()=>{
      if(disconnected||session!==attempt)return;
      const type=(rec.mimeType||parts[0]?.type||'video/mp4').split(';')[0];
      confirm(new File(parts,['NEX-story',type==='video/mp4'?'mp4':'webm'].join('.'),{type}),'video')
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
  const entries=[['image','Галерея','Только выбранные фото'],['camera','Камера','Сделать снимок в NEX']];
  if(kind==='chat')entries.push(['file','Файл','Документ или видео до 50 МБ']);
  if(kind==='story')entries.unshift(['video','Записать видео','До 60 секунд']);
  screen(head(kind==='chat'?'Прикрепить':kind==='story'?'Добавить в историю':'Добавить фото')+'<div class="media-sources">'+entries.map(([key,title,desc])=>'<button type="button" data-pick="'+key+'"><span>'+sym(key)+'</span><span><b>'+title+'</b><small>'+desc+'</small></span><i>›</i></button>').join('')+'</div><p>Нажмите «Галерея» и выберите фото. NEX получит доступ только к тем файлам, которые вы выберете.</p>');
  for(const button of dlg.querySelectorAll('[data-pick]'))button.onclick=()=>{
   const action=button.dataset.pick;
   if(action==='camera'||action==='video'){shoot(action==='video');return}
   const input=document.createElement('input');input.type='file';input.hidden=true;if(action==='image')input.accept='image/*';
   dlg.querySelector('section').append(input);
   input.onchange=()=>{const f=input.files[0];if(f)confirm(f,action)};
   input.click()
  }
 }
 menu();dlg.showModal()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&document.querySelector('.media-picker[data-mode=camera]'))closePicker()});
window.addEventListener('pagehide',closePicker);
