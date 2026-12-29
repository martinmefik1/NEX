// Both origins terminate at the same Supabase project. Never forward a request to a user-provided URL.
const origin='https://gngipfezkloewlwmpqer.supabase.co';
const backup='https://gngipfezkloewlwmpqer.functions.supabase.co/nex-route';
let viaBackup=false,probeTimer,probeKey,routeEpoch=0;
function retryDirect(delay=60000){
 clearTimeout(probeTimer);
 if(!viaBackup||!probeKey)return;
 const epoch=routeEpoch;
 probeTimer=setTimeout(async()=>{
  if(!viaBackup||epoch!==routeEpoch)return;
  if(document.hidden||!navigator.onLine){retryDirect();return}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);
  try{
   const res=await fetch(origin+'/auth/v1/health',{headers:{apikey:probeKey},signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error'});
   if(res.ok&&res.headers.get('content-type')?.includes('application/json')&&(await res.json())?.version&&epoch===routeEpoch){choose(false);return}
  }catch{}finally{clearTimeout(timer)}
  if(epoch===routeEpoch)retryDirect(120000)
 },delay)
}
window.addEventListener?.('online',()=>retryDirect(1000));
const pref='nex.backup.until';
try{viaBackup=+sessionStorage.getItem(pref)>Date.now()}catch{}
function choose(fallback){
 viaBackup=fallback;routeEpoch++;retryDirect();
 try{sessionStorage.setItem(pref,String(fallback?Date.now()+600000:0))}catch{}
 window.dispatchEvent(new CustomEvent('nex:route',{detail:fallback}))
}
export function backupMode(){return viaBackup}
export function switchRoute(other=!viaBackup){choose(other)}
// A public health request can select the alternate origin before a token
// refresh or sign-in. These writes must never be raced across two hosts.
let checking=null;
export function prepareConnection(key){
 if(checking)return checking;
 probeKey=key;retryDirect(5000);
 checking=nexFetch(origin+'/auth/v1/health',{headers:{apikey:key}})
  .catch(()=>null).finally(()=>{checking=null});
 return checking
}
export async function nexFetch(input,init){
 const request=new Request(input,init),u=new URL(request.url);
 if(u.origin!==origin)return fetch(request);
 const read=request.method==='GET'||request.method==='HEAD',blob=u.pathname.startsWith('/storage/');
 const health=u.pathname==='/auth/v1/health',call=u.pathname==='/rest/v1/rpc/nex_rtc';
 if(checking&&!read&&u.pathname.startsWith('/auth/'))await checking;
 const first=viaBackup;
 const once=async relay=>{
  const ctrl=new AbortController(),cancel=()=>ctrl.abort();
  if(request.signal.aborted)ctrl.abort();
  else request.signal.addEventListener('abort',cancel,{once:true});
  let timer=setTimeout(cancel,call?6200:health?2400:read&&relay===first?4800:blob?95000:21000);
  try{
   const url=relay?backup+u.pathname+u.search:request.url;
   const opts={method:request.method,headers:request.headers,signal:ctrl.signal,credentials:'omit',cache:'no-store',redirect:'error',keepalive:request.keepalive||u.pathname.endsWith("/rpc/nex_pulse")};
   if(!read&&(request.body!=null||init?.body!=null||request.headers.has('content-type')))opts.body=await request.arrayBuffer();
   const res=await fetch(url,opts);
   if(read&&relay===first&&(res.status>=500||res.headers.get('content-type')?.includes('text/html')&&!blob))throw Error('server');
   if(blob&&read){clearTimeout(timer);timer=setTimeout(cancel,95000)}
   if(res.status===204||res.status===304||request.method==='HEAD')return res;
   // Also catch a stalled body, e.g. after the first packet of a larger photo.
   const data=await res.arrayBuffer();
   return new Response(data,{status:res.status,statusText:res.statusText,headers:res.headers});
  }finally{clearTimeout(timer);request.signal.removeEventListener('abort',cancel)}
 };
 try{return await once(first)}catch(e){
  if(request.signal.aborted)throw e;
  // Do not retry POST, uploads, edits or deletes after an uncertain result.
  if(!read){if(viaBackup===first)choose(!first);throw e}
  if(first!==viaBackup)return once(viaBackup);
  const res=await once(!first);if(res.status<500&&viaBackup===first)choose(!first);return res
 }
}
