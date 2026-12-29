import {line} from './pulse.js?v=170';
const key='nex.flow.1';
export const flow={auto:true,calls:true,compact:false,previews:true,motion:true,stories:true,sounds:true,enter:true,detail:false,volume:62,precise:false,speech:"ui",glass:true,glassDepth:68,slim:true,ringtone:true,ringVolume:75,ringVibrate:true,videoSpeaker:true,startMuted:false,onlineBadges:true,keepDrafts:true,autoStory:true,press:true,toolbar:true};
try{
 const prefs=JSON.parse(localStorage.getItem(key));
 for(const k in flow)if(typeof prefs?.[k]===typeof flow[k])flow[k]=prefs[k]
}catch{}
export function renewMotion(el){
 if(!el||!flow.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 el.animate?.([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:225,easing:'cubic-bezier(.15,.7,.25,1)'})
}
export function applyFlow(){
 for(const k of ['auto','compact','previews','motion','stories','detail','glass','slim','press','toolbar','onlineBadges'])document.documentElement.dataset[k]=String(flow[k]);
 const glass=Math.min(100,Math.max(0,flow.glassDepth));
 document.documentElement.style.setProperty('--frost',(99-glass*.37)+'%');
 document.documentElement.style.setProperty('--blur',(6+glass*.19)+'px');
 for(const el of rounds)el.refresh?.()
}
export function extraPanel(){
 const rows=[
 ['Чаты',[['onlineBadges','Статус в сети','Зелёные точки рядом с аватарами'],['keepDrafts','Сохранять черновики','При переходах между чатами до закрытия страницы'],['compact','Компактный список','Больше диалогов на экране'],['previews','Текст в списке чатов','Показывать последнюю реплику'],['stories','Истории','Показывать над списком чатов'],['enter','Отправка по Enter','Shift + Enter переносит строку']]],
 ['Видео и звонки',[['precise','Улучшенная расшифровка','Более крупная модель, около 275 МБ. Требует больше памяти и времени.'],['ringtone','Рингтон и гудки','Независимо от звука сообщений'],['ringVibrate','Вибрация вызова','Если устройство поддерживает вибрацию'],['videoSpeaker','Громкая связь для видео','Выбирать динамик при начале видеозвонка, если он доступен'],['startMuted','Начинать с выключенным микрофоном','Включайте микрофон вручную в каждом звонке'],['autoStory','Листать истории автоматически','Перейти к следующей после просмотра'],['auto','Автопросмотр кружков','Без звука, только на экране'],['calls','Входящие звонки','Принимать вызовы, пока открыт NEX'],['sounds','Сигнал внутри чата','Короткий звук вместо баннера']]],
 ['Интерфейс',[['slim','Больше места на телефоне','Уменьшить отступы в списке чатов и диалогах'],['toolbar','Быстрый доступ к стикерам','Кнопка рядом с полем сообщения'],['press','Отклик при нажатии','Анимация кнопок и долгого нажатия'],['glass','Liquid Glass','Прозрачные панели и размытие фона'],['motion','Плавные переходы','Учитывают настройки движения устройства'],['detail','Контрастные сообщения','Выделить границы сообщений']]]];
 const language='<label class="speech-choose">Язык голосовых и кружков<select data-flow="speech">'+Object.entries({ui:'Как в NEX',ru:'Русский',en:'English',de:'Deutsch',fr:'Français',es:'Español',tr:'Türkçe',uk:'Українська',auto:'Определять по записи'}).map(([v,n])=>'<option value="'+v+'" '+(v===flow.speech?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 return rows.map(([group,items])=>'<div class="settings-group"><h3>'+group+'</h3><div class="settings-section">'+items.map(([id,text,desc])=>'<label class="switch-row"><span><strong>'+text+'</strong><small>'+desc+'</small></span><input type="checkbox" data-flow="'+id+'" '+(flow[id]?'checked':'')+'></label>').join('')+(group==='Интерфейс'?rangeControl('glassDepth','Прозрачность стекла'):group==='Видео и звонки'?rangeControl('ringVolume','Громкость звонка')+language:'')+'</div></div>').join('')
}
export function rangeControl(k,title){
 return '<label class="volume-control"><span>'+title+'</span><output>'+flow[k]+'%</output><input type="range" min="0" max="100" step="1" value="'+flow[k]+'" data-flow="'+k+'" style="--level:'+flow[k]+'%"></label>'
}
document.addEventListener('input',e=>{
 const k=e.target.dataset.flow;if(!['glassDepth','volume','ringVolume'].includes(k))return;
 flow[k]=Number(e.target.value);e.target.previousElementSibling.value=flow[k]+'%';
 e.target.style.setProperty('--level',flow[k]+'%');if(k==='glassDepth')applyFlow()
});
document.addEventListener('change',e=>{
 const k=e.target.dataset.flow;if(!Object.hasOwn(flow,k))return;
 flow[k]=k==='speech'?e.target.value:e.target.type==='range'?Number(e.target.value):e.target.checked;
 try{localStorage.setItem(key,JSON.stringify(flow))}catch{}applyFlow()
});
let playing=null;
export function stopPlayback(){
 const prev=playing;playing=null;
 if(prev){
  prev.pause();
  if(prev.ref)prev.ref.reset();
  else if(prev.readyState)prev.currentTime=0
 }
 const bar=document.querySelector('#playback');if(bar){bar.hidden=true;bar.replaceChildren()}
}
export function audioBar(el,name,kind){
 const bar=document.querySelector('#playback');if(!bar||!el.closest('#private-messages'))return;
 const paint=()=>{
  if(playing!==el)return;
  bar.querySelector('[data-pause]').textContent=el.paused?'▶':'Ⅱ';
  bar.querySelector('[data-pause]').ariaLabel=el.paused?'Продолжить':'Пауза';
  bar.querySelector('[data-speed]').textContent=el.playbackRate+'×';
  const label=el.closest('.wave-player')?.querySelector('.speed');
  if(label)label.textContent=el.playbackRate+'×';
  bar.style.setProperty('--pos',(Number.isFinite(el.duration)&&el.duration?100*el.currentTime/el.duration:0)+'%')
 };
 const activate=()=>{
  if(el.muted||!el.isConnected)return;
  if(playing!==el){
   stopPlayback();playing=el;
   if(mutedPreview&&mutedPreview.v!==el)mutedPreview.v.pause();
   bar.innerHTML='<button data-pause></button><button class="nx-track"><strong></strong><small></small></button><button data-speed aria-label="Скорость"></button><button data-stop aria-label="Закрыть плеер">'+line('close')+'</button>';
   bar.querySelector('strong').textContent=name;
   bar.querySelector('small').textContent=kind;
   bar.querySelector('[data-stop]').onclick=stopPlayback;
   bar.querySelector('[data-speed]').onclick=()=>{el.playbackRate=({1:1.5,1.5:2,2:3,3:.5,0.5:.75,0.75:1.25,1.25:1})[el.playbackRate]||1};
   bar.querySelector('[data-pause]').onclick=()=>el.paused?el.play().catch(()=>{}):el.pause();
   bar.querySelector('.nx-track').onclick=()=>el.scrollIntoView({block:'center',behavior:flow.motion?'smooth':'instant'});
   bar.hidden=false
  }
  paint()
 };
 // An already playing muted loop does not emit a second 'play' event on unmute.
 el.addEventListener('play',activate);el.addEventListener('nex:listen',activate);
 for(const event of ['timeupdate','pause','ratechange'])el.addEventListener(event,paint);
 el.addEventListener('ended',()=>{if(playing===el)stopPlayback()});
 el.addEventListener('pause',()=>{if(playing===el&&!el.ref)selectPreview()})
}
window.addEventListener('nex:locked',stopPlayback);
window.addEventListener('nex:call-start',stopPlayback);

const rounds=new Set();
let mutedPreview=null,foreground=null;
function selectPreview(){
 let selected;
 if(flow.auto&&!document.hidden&&!foreground&&(!playing||playing.paused)&&!document.documentElement.dataset.locked){
  for(const entry of rounds){
   if(!entry.v.isConnected||!entry.visible||entry.v.closest('[inert]')||entry.v.closest('dialog:not([open])'))continue;
   if(document.querySelector('dialog[open]')&&!entry.v.closest('dialog[open]'))continue;
   if(!selected||entry.ratio>=selected.ratio)selected=entry
  }
 }
 if(mutedPreview&&mutedPreview!==selected&&mutedPreview!==foreground){mutedPreview.v.pause()}
 mutedPreview=selected;
 if(selected&&selected.v.paused){selected.v.muted=true;selected.v.loop=true;selected.v.play().catch(()=>{})}
}
const roundObserver=new IntersectionObserver(entries=>{
 for(const x of entries){const item=x.target.ref;if(!item)continue;item.visible=x.isIntersecting&&x.intersectionRatio>.25;item.ratio=x.intersectionRatio;
 if(!item.visible&&foreground===item&&playing!==item.v&&!item.v.closest('#private-messages'))item.reset()
 }
 selectPreview()
},{threshold:[0,.26,.6,.95]});
export function shutdownMedia(){
 stopPlayback();
 for(const item of rounds){roundObserver.unobserve(item.v);item.v.pause();item.v.ref=null}
 rounds.clear();foreground=mutedPreview=null;
 document.querySelectorAll('.wave-player audio').forEach(v=>v.pause());
}
new MutationObserver(()=>{
 if(playing&&!playing.isConnected)stopPlayback();
 for(const item of rounds)if(!item.v.isConnected||item.v.closest('dialog:not([open])')){
  item.v.pause();roundObserver.unobserve(item.v);if(foreground===item)foreground=null;if(mutedPreview===item)mutedPreview=null;rounds.delete(item);item.v.ref=null
 }
 if(rounds.size)selectPreview()
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','inert']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){playing?.pause();if(!playing)foreground?.reset()}selectPreview()});
export function roundPlayer(slot,v){
 const shell=document.createElement('div');shell.className='round-shell';
 v.playsInline=true;v.muted=v.defaultMuted=true;v.loop=true;v.className='video-round';v.preload='metadata';
 v.tabIndex=0;v.setAttribute('role','button');v.ariaLabel='Смотреть со звуком';
 shell.innerHTML='<i class="ring-progress"></i><span class="clip-clock"></span>';
 shell.prepend(v);slot.replaceChildren(shell);
 const time=shell.querySelector('span');
 const paint=()=>{
  const length=Number.isFinite(v.duration)?v.duration:0,n=Math.max(0,Math.ceil(length-(v.muted?0:v.currentTime)));
  const text=(v.muted?'Без звука':'')+(n?(v.muted?' · ':'')+Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'');
  if(time.textContent!==text)time.textContent=text;
  if(!v.muted)shell.style.setProperty('--arc',length?360*v.currentTime/length+'deg':'0deg')
 };
 const item=v.ref={v,visible:false,ratio:0,refresh:selectPreview,reset(){
  if(item===foreground)foreground=null;
  shell.classList.remove('listening');v.pause();v.loop=true;v.muted=true;v.ariaLabel='Смотреть со звуком';paint()
 }};
 rounds.add(item);roundObserver.observe(v);
 v.ontimeupdate=v.ondurationchange=paint;
 v.onloadedmetadata=()=>{if(!flow.auto)v.currentTime=.03;paint()};
 v.onended=()=>{item.reset();selectPreview()};
 v.onplay=()=>shell.classList.add('playing');v.onpause=()=>shell.classList.remove('playing');
 v.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();v.click()}};
 v.onclick=()=>{
  if(foreground===item){
   if(v.paused){v.ariaLabel='Пауза';v.play().catch(()=>{time.textContent='Нажмите для повтора'})}
   else{v.pause();v.ariaLabel='Продолжить'}
   return
  }
  foreground?.reset();foreground=item;
  for(const el of document.querySelectorAll('.wave-player audio,.video-round'))if(el!==v)el.pause();
  v.loop=false;v.muted=false;v.currentTime=0;v.ariaLabel='Пауза';shell.classList.add('listening');
  paint();v.dispatchEvent(new Event('nex:listen'));
  v.play().catch(()=>{if(playing===v)stopPlayback();item.reset();time.textContent='Нажмите для повтора'})
 };
 paint()
}
const texts=new Map();let worker,job,cleanup,workerMode;
export function endSpeech(){worker?.terminate();worker=job=null;clearTimeout(cleanup);texts.clear()}
async function audioSlice(url){
 const data=await (await fetch(url)).arrayBuffer();
 const ctx=new OfflineAudioContext(1,1,16000);
 const buf=await ctx.decodeAudioData(data);
 if(!buf.length||buf.duration>1803)throw Error('length');
 const mono=new Float32Array(buf.length);
 for(let c=0;c<buf.numberOfChannels;c++){const ch=buf.getChannelData(c);for(let n=0;n<ch.length;n++)mono[n]+=ch[n]/buf.numberOfChannels}
 // Bound the gain and retain short pauses at both ends. Silent input confuses Whisper.
 let peak=0,start=mono.length,end=0;
 for(let i=0;i<mono.length;i++)peak=Math.max(peak,Math.abs(mono[i]));
 const floor=Math.max(.00025,.008*peak);
 for(let i=0;i<mono.length;i+=320){
  let sum=0;
  for(let n=i;n<Math.min(mono.length,i+320);n++)sum+=mono[n]*mono[n];
  if(sum>320*floor*floor){start=Math.min(i,start);end=i+320}
 }
 if(end<=start)return null;
 const result=mono.slice(Math.max(start-6400,0),end+6400);
 const gain=Math.min(16,.94/peak);
 for(let i=0;i<result.length;i++)result[i]*=gain;
 return result
}
export function addTranscript(slot,media,m){
 const button=document.createElement('button'),area=document.createElement('div');
 button.type='button';button.className='transcribe';button.ariaLabel='Показать текст записи';button.innerHTML='<b>А</b><span>Текст</span>';
 area.className='speech-copy';area.hidden=true;area.setAttribute('aria-live','polite');
 slot.append(button,area);
 function set(show){area.hidden=!show;button.setAttribute('aria-expanded',String(show));button.querySelector('span').textContent=show?'Свернуть':'Текст';if(show)renewMotion(area)}
 button.onclick=async()=>{
  if(!area.hidden){set(false);return}
  set(true);
  const language=flow.speech==='ui'?(document.documentElement.lang||'ru').split('-')[0]:flow.speech;
  const precise=flow.precise,key=m.id+':'+language+':'+precise;
  if(texts.has(key)){area.textContent=texts.get(key);return}
  if(job){area.textContent='Уже распознаём запись. Попробуйте через минуту.';return}
  clearTimeout(cleanup);const id=crypto.randomUUID();job=id;
  area.textContent='Распознаём на устройстве. Первая загрузка модели и движка — около '+(precise?275:105)+' МБ.';
  let guard;
  const finish=message=>{
   if(job!==id)return;job=null;clearTimeout(guard);
   area.textContent=message;
   cleanup=setTimeout(()=>{worker?.terminate();worker=null},180000);
  };
  const failed=()=>{if(job!==id)return;worker?.terminate();worker=null;finish('Не удалось распознать речь. Проверьте связь. Если памяти мало, выключите улучшенную расшифровку в разделе «Поведение NEX».')};
  try{
   const audio=await audioSlice(media.src);if(job!==id)return;
   if(!audio){finish("В записи не слышно речи.");return}
   if(workerMode!==precise){worker?.terminate();worker=null;workerMode=precise}
   worker??=new Worker(new URL('./speech.js?v=170',import.meta.url),{type:'module'});
   worker.onerror=failed;guard=setTimeout(failed,300000);
   worker.onmessage=({data})=>{
    if(job!==id)return;
    if(data.error)return failed();
    if(data.status){area.textContent=data.status;return}
    const text=data.text?.trim();if(text)texts.set(key,text);
    finish(text||'В записи не удалось разобрать речь.')
   };
   worker.postMessage({audio,language,precise},[audio.buffer])
  }catch{finish('Браузер не смог открыть звуковую дорожку этой записи.')}
 }
}
applyFlow();
