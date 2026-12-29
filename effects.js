// Process the frame locally. A feathered portrait window avoids uploading camera images.
const canvas=()=>document.createElement('canvas');
export function processor(){
 const raw=canvas(),matte=canvas(),layer=canvas(),small=canvas();
 const rc=raw.getContext('2d'),mc=matte.getContext('2d'),lc=layer.getContext('2d'),sc=small.getContext('2d');
 return (ctx,source,mode,filter='none',zoom=1)=>{
  const w=ctx.canvas.width,h=ctx.canvas.height;
  if(raw.width!==w||raw.height!==h||!matte.ready){
   raw.width=matte.width=layer.width=w;raw.height=matte.height=layer.height=h;small.width=28;small.height=Math.round(h*28/w);
   mc.save();mc.scale(w,h);const gradient=mc.createRadialGradient(.5,.53,.26,.5,.53,.48);gradient.addColorStop(0,'black');gradient.addColorStop(1,'transparent');mc.fillStyle=gradient;mc.fillRect(0,0,1,1);mc.restore();matte.ready=true
  }
  rc.save();rc.filter=filter;rc.translate(w/2,h/2);rc.scale(zoom,zoom);rc.translate(-w/2,-h/2);source(rc);rc.restore();
  if(!mode){ctx.drawImage(raw,0,0);return}
  if(mode==='blur'){
   sc.drawImage(raw,0,0,small.width,small.height);
   ctx.imageSmoothingEnabled=true;ctx.drawImage(small,0,0,w,h)
  }else if(typeof mode==='object'){ctx.drawImage(mode,0,0,w,h)}
  else{const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,mode==='sun'?'#ffbb75':'#5862cb');g.addColorStop(1,mode==='sun'?'#902347':'#0c2e46');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
  lc.globalCompositeOperation='copy';lc.drawImage(raw,0,0);
  lc.globalCompositeOperation='destination-in';lc.drawImage(matte,0,0);
  ctx.drawImage(layer,0,0)
 }
}
export function cameraTools(view,flip,track,kind,hint){
 const box=document.createElement('div'),abort=new AbortController(),signal=abort.signal;
 box.className='nx-camera';box.innerHTML='<button type="button">Свет</button><button type="button" aria-pressed="false">Размытие краёв</button><select aria-label="Цвет кадра"><option value="none">Оригинал</option><option value="contrast(1.18) saturate(1.3)">Ярче</option><option value="sepia(.45)">Тепло</option><option value="grayscale(1)">Ч/б</option><option value="hue-rotate(35deg)">Оттенок</option><option value="glasses">Маска · очки</option><option value="crown">Маска · корона</option></select>';
 view.parentElement.append(box);const [light,blur,choice]=box.children;
 let zoom=1,start,base,last=0;
 const opt={blur:kind==='round'&&localStorage.getItem('nex.clipBlur')==='1'};
 const overlay=document.createElement('span');overlay.className='nx-mask';surfaceForMask().append(overlay);
 function surfaceForMask(){return view.parentElement}
 const sync=()=>{overlay.textContent=choice.value==='glasses'?'🕶️':choice.value==='crown'?'👑':'';overlay.style.top=choice.value==='glasses'?'45%':'26%';blur.setAttribute('aria-pressed',String(opt.blur));light.hidden=!track()?.getCapabilities?.().torch;view.style.filter=overlay.textContent?'none':choice.value};
 blur.onclick=async()=>{opt.blur=!opt.blur;
  const t=track();if(t?.getCapabilities?.().backgroundBlur?.includes?.(true)){
   try{await t.applyConstraints({advanced:[{backgroundBlur:opt.blur}]})}catch{}
  }
  if(kind==='round')localStorage.setItem('nex.clipBlur',opt.blur?'1':'0');sync()};
 light.onclick=async()=>{try{const t=track();await t.applyConstraints({advanced:[{torch:!t.getSettings().torch}]});light.setAttribute('aria-pressed',String(t.getSettings().torch))}catch{hint('Вспышка недоступна')}};
 choice.onchange=sync;
 const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 const surface=view.parentElement;
 surface.addEventListener('touchstart',e=>{
  if(e.target.closest('button,select,input'))return;
  if(e.touches.length===2){start=distance(e.touches);base=zoom;last=0}
  else{const now=Date.now();if(now-last<330){flip.click();last=0}else last=now}
 },{signal,passive:true});
 surface.addEventListener('dblclick',e=>{if(!e.target.closest('button,select,input')&&matchMedia('(pointer:fine)').matches)flip.click()},{signal});
 surface.addEventListener('touchmove',e=>{if(start&&e.touches.length===2){e.preventDefault();zoom=Math.max(1,Math.min(4,base*distance(e.touches)/start));view.style.scale=zoom}},{passive:false,signal});
 const effect=processor();sync();
 return {sync,draw(ctx,source){if(!opt.blur&&zoom===1&&choice.value==='none')source(ctx);else effect(ctx,source,opt.blur?'blur':'',overlay.textContent?'none':choice.value,zoom);
  if(overlay.textContent){
   const {width:w,height:h}=ctx.canvas;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=Math.round(.32*w)+'px system-ui';ctx.fillText(overlay.textContent,w/2,h*(choice.value==='glasses'?.45:.26));ctx.restore()
  }},close(){abort.abort();view.style.scale='';view.style.filter='';box.remove();overlay.remove()}}
}
export async function videoFX(s,mode){
 const input=s.rawVideo||s.stream.getVideoTracks()[0];if(!input)return;
 if(mode&&!s.rawVideo){
  const v=document.createElement('video');v.muted=v.playsInline=true;v.srcObject=new MediaStream([input]);await v.play();
  const c=canvas();c.width=640;c.height=Math.round(640*v.videoHeight/v.videoWidth)||480;
  const ctx=c.getContext('2d'),render=processor();s.rawVideo=input;
  const frame=()=>{if(v.readyState>=2&&s.fxMode)render(ctx,o=>o.drawImage(v,0,0,c.width,c.height),s.fxMode)};
  s.fxMode=mode;frame();const timer=setInterval(frame,50);
  s.processed=c.captureStream(20).getVideoTracks()[0];s.endFX=()=>{clearInterval(timer);v.pause();v.srcObject=null;s.processed.stop();s.rawVideo=null;s.endFX=null};
 }
 s.fxMode=mode;
 const next=mode?s.processed:input,old=s.stream.getVideoTracks()[0];if(next===old)return;
 next.enabled=old.enabled;
 for(const e of s.edges.values())if(e.pc&&!e.via){const tx=e.pc.getSenders().find(x=>x.track===old);if(tx)await tx.replaceTrack(next)}
 s.stream.removeTrack(old);s.stream.addTrack(next);s.$('.near').srcObject=s.stream;s.source?.then(x=>x.resetCamera());
 if(!mode)s.endFX?.()
}
