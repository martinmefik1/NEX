import {videoFX} from './effects.js?v=170';
function recorder(s,stop){
 const ctx=s.ctx,dest=ctx.createMediaStreamDestination(),nodes=[],streams=new Set([s.stream]);
 for(const e of s.edges.values())streams.add(e.player.srcObject);
 for(const stream of streams){
  if(!stream?.getAudioTracks().length)throw Error('audio');
  const source=ctx.createMediaStreamSource(stream);source.connect(dest);nodes.push(source)
 }
 let timer;const data=[],output=dest.stream,canvas=document.createElement('canvas');
 if(s.video&&canvas.captureStream){
  const frames=[s.$('.near'),...[...s.edges.values()].map(e=>e.via?e.canvas:e.player)];
  canvas.width=960;canvas.height=frames.length<=2?360:720;
  const c=canvas.getContext('2d');
  timer=setInterval(()=>{c.fillStyle='#101520';c.fillRect(0,0,960,720);frames.forEach((v,i)=>{
   if(v.hidden||v.readyState<2)return;
   try{c.drawImage(v,(i%2)*480,Math.floor(i/2)*360,480,360)}catch{}
  })},70);output.addTrack(canvas.captureStream(14).getVideoTracks()[0])
 }
 const cleanup=()=>{clearInterval(timer);output.getTracks().forEach(t=>t.stop());nodes.forEach(n=>n.disconnect())};
 let rec;
 try{rec=new MediaRecorder(output);rec.ondataavailable=e=>{if(e.data.size)data.push(e.data)};rec.onerror=stop;rec.start(1000)}catch(e){cleanup();throw e}
 rec.onstop=()=>{
  cleanup();if(!data.length)return;
  const type=rec.mimeType||data[0].type,url=URL.createObjectURL(new Blob(data,{type})),a=document.createElement('a');
  a.href=url;a.download='NEX-'+Date.now()+(/mp4/.test(type)?'.mp4':'.webm');a.click();setTimeout(()=>URL.revokeObjectURL(url),90000)
 };
 return ()=>{if(rec.state!=='inactive')rec.stop();cleanup()}
}
export function meeting(s,db,uid,device,upgrade){
 const d=s.modal,bar=document.createElement('section'),panel=document.createElement('section');
 bar.className='nx-call-top';bar.innerHTML='<button data-fold>Свернуть</button><button data-options>Ещё</button><button data-stop hidden>Остановить</button><b></b>';
 d.querySelector('.call-area').append(bar,panel);
 const [fold,menu,end,status]=bar.children;
 panel.className='nx-call-options';panel.hidden=true;
 d.onclose=null;let folded=false,busy=false,closed=false,state,rec,upgradePending=false,renewed=0,lastConsent;
 fold.onclick=()=>{
  folded=!folded;s.minimized=folded;panel.hidden=true;s.$('.call-sheet').hidden=true;
  fold.textContent=folded?'К звонку':'Свернуть';d.classList.toggle('nx-folded',folded);
  s.switching=(s.switching||0)+1;d.close();if(folded)d.show();else d.showModal()
 };
 const stopRecording=()=>{rec?.();rec=null};
 function reset(){stopRecording();state=null;status.textContent='';end.hidden=true;d.classList.remove('nx-rec');bar.querySelector('[data-accept]')?.remove()}
 const update=async(act='check')=>{
  if(closed||!s.sent||!s.edges.size||s.phase!=='connected'||busy&&act==='check')return;
  const request=state?.request;const version=++s.controlVersion;busy=true;
  try{
   const {data:a,error}=await db.rpc('nex_services',{op:'consent',x:{device,id:s.id,action:act,request}});
   if(closed||s.controlVersion!==version)return;
   if(error)throw error;
   if(!a?.request){reset();return}
   if(state?.request!==a.request)reset();
   state=a;renewed=Date.now();
   const record=a.mode==='record',ok=a.approvals.includes(uid),complete=a.approvals.length===a.participants.length;
   end.hidden=false;end.textContent=ok?'Стоп':'Отказать';
   status.textContent=(record?'Запись':'Видео')+' · '+a.approvals.length+'/'+a.participants.length;
   if(!ok&&!bar.querySelector('[data-accept]')){
    const b=document.createElement('button');b.dataset.accept='1';b.textContent=record?'Разрешить запись':'Включить видео';
    b.onclick=()=>{if(confirm(record?'Разрешить инициатору сохранить разговор на своём устройстве? При изменении состава запись остановится.':'Перейти на видеосвязь и включить вашу камеру?'))update('yes')};
    bar.append(b)
   }
   if(ok)bar.querySelector('[data-accept]')?.remove();
   if(!complete)return;
   if(record){
    if(a.participants.length!==s.edges.size+1){reset();return}
    status.textContent='● Идёт запись';d.classList.add('nx-rec');
    if(a.host===uid&&!rec){if(lastConsent===a.request)return;lastConsent=a.request;rec=recorder(s,()=>update('stop'))}
   }else if(!s.video&&!upgradePending){
    upgradePending=true;try{await upgrade();s.message('Камера включена')}finally{upgradePending=false}
   }else if(s.video){status.textContent='Видео включено';if(uid===a.host&&Date.now()-Date.parse(a.expires)+60000>12000)update('stop')}
  }catch{
   stopRecording();if(act!=='check'||state){s.message('Действие недоступно. Проверьте соединение');if(state&&act!=='stop')update('stop')}reset()
  }finally{busy=false}
 };
 s.controlVersion=0;
 const stop=()=>{stopRecording();update('stop')};end.onclick=stop;
 const timer=setInterval(()=>{if(rec&&Date.now()-renewed>5000)stop();else update()},1700);
 menu.onclick=()=>{
  panel.hidden=!panel.hidden;if(panel.hidden)return;
  panel.innerHTML='<strong>Участники</strong>';
  const btn=(title,fn)=>{const b=document.createElement('button');b.textContent=title;b.onclick=fn;panel.append(b);return b};
  for(const e of s.edges.values()){
   const label=document.createElement('label'),range=document.createElement('input');range.type='range';range.min=0;range.max=100;range.value=(e.volume??1)*100;
   label.textContent=s.members.find(p=>p.id===e.peer)?.name||'Громкость';
   range.oninput=()=>{e.volume=+range.value/100;if(e.gain)e.gain.gain.value=e.volume;else{e.player.volume=e.volume;e.player.muted=e.volume===0}};label.append(range);panel.append(label)
  }
  const ask=act=>{
   if(s.phase!=='connected')return s.message('Дождитесь соединения');
   if(state)return s.message('Уже есть активный запрос');
   if(confirm(act==='record'?'Запросить согласие всех участников на запись? Файл сохранится на этом устройстве.':'Запросить переход на видео и разрешить включение камеры после согласия всех?')){panel.hidden=true;update(act)}
  };
  if(!s.video)btn('Предложить видео',()=>ask('video'));
  if(window.MediaRecorder)btn('Запросить запись',()=>ask('record'));
  if(s.video){
   const effect=async mode=>{try{await videoFX(s,mode);panel.hidden=true}catch{s.message('Эффект недоступен')}};
   btn(s.fxMode==='blur'?'Выключить размытие':'Размыть края фона',()=>effect(s.fxMode==='blur'?'':'blur'));
   btn('Фон · сумерки',()=>effect('blue'));btn('Фон · закат',()=>effect('sun'));
   btn('Моё фото на фон',()=>{const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async()=>{if(!f.files[0])return;const img=new Image();img.src=URL.createObjectURL(f.files[0]);try{await img.decode();if(!closed)effect(img)}finally{URL.revokeObjectURL(img.src)}};f.click()});
   btn('Оригинал',()=>effect(''))
  }
 };
 return {changed(){if(state&&state.participants.length!==s.edges.size+1)reset()},close(){closed=true;clearInterval(timer);reset();s.rawVideo?.stop();s.endFX?.()}}
}
