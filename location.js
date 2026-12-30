import {popup} from './pulse.js?v=180';
import {hint} from './capture.js?v=180';

// There is at most one broadcaster in this tab. The server independently enforces the deadline.
let sharing=null,reading=false;
export function stopSharing(){
 const s=sharing;if(!s)return;
 sharing=null;clearTimeout(s.timeout);
 if(s.watch!=null)navigator.geolocation.clearWatch(s.watch);
 document.querySelector('#end-share')?.remove();
 if(s.started)s.db.from('nex_live_geo').delete().eq('id',s.id).then(({error})=>{if(error)hint('Обновления остановлены. Последняя точка доступна до конца таймера.')});
 refreshGeo(s.db)
}
window.addEventListener('nex:locked',stopSharing);
window.addEventListener('pagehide',stopSharing);
export function shareLocation(db,c,title,refresh,valid){
 if(!navigator.geolocation)return hint('Геолокация недоступна');
 if(sharing)return hint('Сначала завершите текущую трансляцию');
 const dlg=popup('Геопозиция','<div class="nx-fields"><b></b><p>Участники чата смогут видеть вашу точку на карте 15 минут. Обновления идут, пока NEX открыт. В фоне они могут остановиться. Вы можете закончить передачу раньше.</p><button class="form-primary">Поделиться на 15 минут</button></div>');
 dlg.querySelector('b').textContent=title;
 dlg.querySelector('.form-primary').onclick=()=>{
  if(!valid()||sharing)return;
  dlg.close();
  const id=crypto.randomUUID(),s=sharing={id,db};
  const b=document.createElement('button');b.id='end-share';b.textContent='Геопозиция · Остановить';b.onclick=stopSharing;document.body.append(b);
  const fail=()=>{if(sharing===s){stopSharing();hint('Передача остановлена. Проверьте сеть и доступ к геопозиции.')}};
  s.timeout=setTimeout(()=>{if(sharing===s)stopSharing()},900000);
  let writing=false,last=0;
  s.watch=navigator.geolocation.watchPosition(async ({coords})=>{
   if(s!==sharing||writing||Date.now()-last<4500||document.hidden)return;
   last=Date.now();writing=true;
   const point={lat:coords.latitude,lng:coords.longitude},room=c.k==='room';
   try{
    if(!s.started){
     const result=await db.from(room?'nex_room_messages':'nex_messages').insert({id,live_geo:true,body:'Геопозиция · 15 минут',[room?'room_id':'recipient_id']:c.t});
     if(result.error)throw result.error;
     if(s!==sharing)return;
     const r=await db.from('nex_live_geo').insert({id,[room?'grp':'dm']:id,...point});
     if(r.error){await db.from(room?'nex_room_messages':'nex_messages').delete().eq('id',id);throw r.error}
     if(sharing!==s){await db.from('nex_live_geo').delete().eq('id',id);return}
     s.started=true;refresh()
    }else{
     const r=await db.from('nex_live_geo').update({...point,stamp:new Date().toISOString()}).eq('id',id).select('id').single();
     if(r.error)throw r.error
    }
    refreshGeo(db)
   }catch{fail()}finally{writing=false}
  },fail,{enableHighAccuracy:true,maximumAge:5000,timeout:25000})
 }
}
export async function refreshGeo(db){
 if(!db||reading||document.hidden)return;
 const els=[...document.querySelectorAll('#private-messages [data-live-geo]')];if(!els.length)return;
 reading=true;
 try{
  const result=await db.from('nex_live_geo').select('id,lat,lng,stamp,until_at').in('id',els.map(b=>b.dataset.liveGeo));
  const map=new Map((result.data||[]).map(row=>[row.id,row]));
  for(const el of els){
   const row=map.get(el.dataset.liveGeo);
   el.removeAttribute('href');
   if(!row||Date.parse(row.until_at)<=Date.now()){
    el.textContent=result.error?'Нет связи с картой':'Геопозиция недоступна или передача завершена';continue
   }
   el.href='https://yandex.ru/maps/?pt='+Number(row.lng)+','+Number(row.lat)+'&z=16';
   el.textContent='Открыть на карте · '+new Date(row.stamp).toLocaleTimeString('ru-RU');
  }
 }finally{reading=false}
}
