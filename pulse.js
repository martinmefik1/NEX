// Independent controls shared between the channel, conversations and attachment preview.
const $=q=>document.querySelector(q);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function highlighted(s,q){
 const value=String(s||''),needle=q?.trim();
 if(!needle)return escape(value);
 const re=new RegExp(needle.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&'),'giu');
 let result='',prev=0;
 for(const hit of value.matchAll(re)){
  result+=escape(value.slice(prev,hit.index))+'<mark>'+escape(hit[0])+'</mark>';prev=hit.index+hit[0].length
 }
 return result+escape(value.slice(prev))
}
const curves={
 quiet:'<path d="M5 5 19 19M7 9v2l-3 6h12M9 5a5 5 0 0 1 8 4v3M10 20q2 2 4 0"/>',
 back:'<path d="m15 6-6 6 6 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 eye:'<path d="M3 3l18 18M10 5.3a11 11 0 0 1 11 6.7 16 16 0 0 1-3 4m-2.5 2A11 11 0 0 1 3 12c.5-1.6 2-3.4 3.6-4.8M10 10a3 3 0 0 0 4 4"/>',
 send:'<path d="M3 4l18 8-18 8 3-8-3-8Zm3 8h15"/>',
 bin:'<path d="M4 6h16M6 6l1 14h10l1-14M10 6V3h4v3M10 10v6m4-6v6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',pin:'<path d="M4 20l5-5m-1-3 4-5V3l9 9h-4l-5 4-4-4Z"/>',
 edit:'<path d="M14 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M18 3l3 3-10 10-4 1 1-4Z"/>',
 find:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 bell:'<path d="M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 20q2 2 4 0M12 2V1"/>',
 exit:'<path d="M12 4H5v16h7m-2-8h11m-4-4 4 4-4 4"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 20v-1a8 6 0 0 1 16 0v1"/>',
 shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 11l3 3 5-5"/>'
};
export const line=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+curves[k]+'</svg>';
export function popup(title,body){
 const d=document.createElement('dialog');d.className='pulse-dialog';
 d.innerHTML='<header><strong>'+escape(title)+'</strong><button type="button" class="dismiss" aria-label="Закрыть">'+line('close')+'</button></header>'+body;
 document.body.append(d);d.querySelector('.dismiss').onclick=()=>d.close();
 d.onclose=()=>d.remove();d.addEventListener('click',e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)d.close()});
 d.showModal();return d
}
export function attachMenu(btn,fire,canHide=true){
 let timer,x,y,block=false;
 function menu(){
  clearTimeout(timer);
  if(!btn.isConnected||btn.disabled||btn.closest('.is-editing')||document.querySelector('.send-options'))return;
  block=true;
  const actions=[...(canHide?[['eye','Скрыть и отправить']]:[]),['quiet','Отправить без звука'],['clock','Отправить позже'],['send','Отправить сейчас']];
  const d=popup('Отправка','<div class="send-options">'+actions.map(([key,label])=>'<button type="button" data-send-mode="'+key+'">'+line(key)+label+'</button>').join('')+'</div>');
  // A held finger may end over an option that was not there on pointerdown.
  // Never apply that synthetic click to a delivery action.
  let engaged=false;
  d.addEventListener('pointerdown',()=>{engaged=true},{capture:true,once:true});
  d.addEventListener('click',e=>{
   if(!engaged&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  const act=opt=>{d.close();if(btn.isConnected)fire(opt)};
  d.querySelector('.send-options').onclick=e=>{
   const mode=e.target.closest('button')?.dataset.sendMode;if(!mode)return;
   if(mode!=='clock')return act({hidden:mode==='eye',silent:mode==='quiet'});
   const local=ms=>{const t=new Date(ms);return new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,16)};
   d.querySelector('strong').textContent='Отправить позже';
   d.querySelector('.send-options').outerHTML='<form class="plan-message"><label>Дата и время на устройстве<input required type="datetime-local" value="'+local(Date.now()+3600000)+'" min="'+local(Date.now()+60000)+'"></label>'+(canHide?'<label class="blur-toggle"><input type="checkbox" name="hidden">Скрыть под размытием</label>':'')+'<label class="blur-toggle"><input type="checkbox" name="quiet">Без звука</label><p class="auth-note">Сообщение отправится, даже если закрыть NEX.</p><button class="form-primary" type="submit">Запланировать</button></form>';
   d.querySelector('form').onsubmit=ev=>{
    ev.preventDefault();const due=new Date(d.querySelector('input').value);
    if(!(due>Date.now())){d.querySelector('p').textContent='Выберите время в будущем';return}
    act({silent:d.querySelector('[name=quiet]').checked,hidden:!!d.querySelector('[name=hidden]')?.checked,due:due.toISOString()})
   }
  }
 }
 btn.addEventListener('touchend',e=>{if(block&&e.cancelable)e.preventDefault()},{passive:false});
 btn.addEventListener('contextmenu',e=>{e.preventDefault();menu()});
 btn.addEventListener('pointerdown',e=>{if(e.button!==0)return;block=false;x=e.clientX;y=e.clientY;clearTimeout(timer);timer=setTimeout(menu,450)});
 btn.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>12)clearTimeout(timer)});
 for(const name of ['pointerup','pointercancel','pointerleave'])btn.addEventListener(name,()=>clearTimeout(timer));
 btn.addEventListener('click',e=>{if(block&&e.detail!==0){e.stopImmediatePropagation();e.preventDefault()}block=false},true);
 btn.onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='F10'){e.preventDefault();menu()}}
}
export function keepLatest(box,contents){
 let following=true,raf,start,settling=0,previous=0,anchor=null;
 // Keep the first visible bubble fixed while a previous page or a photo expands.
 function capture(){
  if(following||!box.clientHeight)return;
  const top=box.getBoundingClientRect().top;
  const rows=contents.children;
  let lo=0,hi=rows.length;
  while(lo<hi){
   const mid=(lo+hi)>>1;
   if(rows[mid].getBoundingClientRect().bottom<=top)lo=mid+1;else hi=mid
  }
  const row=rows[lo];
  anchor=row?.dataset.message?{row,id:row.dataset.message,y:row.getBoundingClientRect().top-top}:null
 }
 function restore(){
  if(!anchor||following||!box.clientHeight)return;
  if(!anchor.row.isConnected)anchor.row=[...contents.children].find(x=>x.dataset.message===anchor.id);
  if(!anchor.row){anchor=null;return}
  const delta=anchor.row.getBoundingClientRect().top-box.getBoundingClientRect().top-anchor.y;
  if(Math.abs(delta)>.75)box.scrollTop+=delta;
  previous=box.scrollTop
 }
 function snap(){
  if(!following||!box.clientHeight||box.closest('[hidden]'))return;
  box.scrollTop=box.scrollHeight;previous=box.scrollTop
 }
 const settle=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>following?snap():restore())};
 const pause=()=>{following=false;settling=0;cancelAnimationFrame(raf);capture()};
 const end=()=>{following=true;anchor=null;snap();settle()};
 function open(){
  settling=performance.now()+2400;end();
  for(const delay of [45,135,280,550,1000,1900])setTimeout(()=>{if(performance.now()<settling)snap()},delay)
 }
 box.addEventListener('wheel',e=>{if(e.deltaY<0)pause()},{passive:true});
 box.addEventListener('touchstart',e=>{start=e.touches[0]?.clientY},{passive:true});
 box.addEventListener('touchmove',e=>{if(e.touches[0]?.clientY>start+4)pause()},{passive:true});
 box.addEventListener('keydown',e=>{if(['PageUp','Home','ArrowUp'].includes(e.key))pause()});
 box.addEventListener('scroll',()=>{
  if(!box.clientHeight)return;
  const pos=box.scrollTop;
  // A programmatic adjustment may dispatch its scroll event after the
  // next resize. Keep the saved row until the reader actually moves.
  if(!following&&anchor&&Math.abs(previous-pos)<.5){restore();return}
  if(box.scrollHeight-pos-box.clientHeight<6&&!box.hasAttribute('data-newer')){following=true;anchor=null}
  else if(pos<previous-1&&performance.now()>settling)pause();
  previous=pos;if(!following)capture()
 },{passive:true});
 const size=new ResizeObserver(()=>following?snap():restore());size.observe(box);size.observe(contents);
 for(const ev of ['load','loadedmetadata','loadeddata'])contents.addEventListener(ev,settle,true);
 window.visualViewport?.addEventListener('resize',settle);
 return {end,open,pause,settle,capture,restore,following:()=>following}
}
export function mobileViewport(tail){
 const vv=window.visualViewport,app=$('#app');if(!vv)return;
 let frame,writing=false,rest=vv.height;
 function measure(){
  frame=0;
  const focus=app.classList.contains('dm-mode')&&document.activeElement?.id==='message-body'&&matchMedia('(pointer:coarse)').matches;
  if(!writing&&!focus)rest=vv.height;
  const smaller=Math.max(innerHeight,rest)-vv.height>95;
  if(vv.scale>1.08||!smaller||(!focus&&!writing)||!app.classList.contains('dm-mode')){
   if(writing){app.classList.remove('typing-mode');writing=false;tail.settle()}
   if(!focus)rest=vv.height;
   return
  }
  writing=true;
  const height=Math.round(vv.height),top=Math.max(0,Math.round(vv.offsetTop));
  app.style.setProperty('--view-h',height+'px');app.style.setProperty('--view-y',top+'px');
  if(!app.classList.contains('typing-mode'))app.classList.add('typing-mode');tail.settle()
 }
 const adjust=()=>{if(!frame)frame=requestAnimationFrame(measure)};
 for(const name of ['resize','scroll'])vv.addEventListener(name,adjust,{passive:true});
 window.addEventListener('resize',adjust);
 window.addEventListener('orientationchange',()=>{rest=0;adjust()});
 document.addEventListener('focusin',adjust);document.addEventListener('focusout',()=>{adjust();setTimeout(adjust,360)});
 new MutationObserver(adjust).observe(app,{attributes:true,attributeFilter:['class']})
}
export function lightbox(sources,index=0,caption=''){
 if(!sources.length)return;
 const dlg=popup('Фото','<div class="enlarged"><img alt="Фото"><div><button aria-label="Предыдущее">‹</button><span></span><button aria-label="Следующее">›</button></div></div>');
 dlg.classList.add('lightbox');
 if(caption){
  const desc=document.createElement('p');desc.className='viewer-caption';desc.textContent=caption;
  dlg.querySelector('.enlarged').append(desc)
 }
 const show=i=>{index=(i+sources.length)%sources.length;dlg.querySelector('img').src=sources[index];dlg.querySelector('span').textContent=(index+1)+' / '+sources.length};
 show(index);const buttons=dlg.querySelectorAll('.enlarged button');
 buttons[0].onclick=()=>show(index-1);buttons[1].onclick=()=>show(index+1);
 if(sources.length===1)dlg.querySelector('.enlarged div').hidden=true;
 dlg.onkeydown=e=>{if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)};
 let x=0,y=0,z=1,tx=0,ty=0,prev=0,z0=1,multi=false,dx,dy;
 const img=dlg.querySelector('img');img.style.touchAction='none';
 const draw=()=>img.style.transform='translate('+tx+'px,'+ty+'px) scale('+z+')';
 const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
 dlg.resetZoom=()=>{tx=ty=0;z=1;draw()};
 img.ondblclick=()=>{if(z>1)dlg.resetZoom();else{z=2;draw()}};
 dlg.ontouchstart=e=>{
  if(e.target.closest('button'))return;
  multi=e.touches.length>1;x=e.touches[0].clientX;y=e.touches[0].clientY;dx=tx;dy=ty;
  if(multi){prev=Math.max(gap(e),1);z0=z}
 };
 dlg.addEventListener('touchmove',e=>{
  if(e.target.closest('button'))return;
  if(e.cancelable)e.preventDefault();
  if(e.touches.length>1)z=Math.max(1,Math.min(5,z0*gap(e)/prev));
  else if(z>1&&!multi){tx=dx+e.touches[0].clientX-x;ty=dy+e.touches[0].clientY-y}
  if(z===1)tx=ty=0;draw()
 },{passive:false});
 dlg.ontouchend=e=>{
  if(multi||z>1||e.target.closest('button'))return;
  const a=e.changedTouches[0].clientX-x,b=e.changedTouches[0].clientY-y;
  if(b>75&&b>Math.abs(a))dlg.close();else if(Math.abs(a)>52&&Math.abs(a)>Math.abs(b))buttons[a<0?1:0].click()
 };
 return dlg
}
