// Both origins terminate at the same Supabase project. Never forward a request to a user-provided URL.
const origin='https://gngipfezkloewlwmpqer.supabase.co';
const backup='https://gngipfezkloewlwmpqer.functions.supabase.co/nex-route';
let viaBackup=false;
const pref='nex.backup.until';
try{viaBackup=+sessionStorage.getItem(pref)>Date.now()}catch{}
function choose(fallback){
 viaBackup=fallback;
 try{sessionStorage.setItem(pref,String(fallback?Date.now()+600000:0))}catch{}
 window.dispatchEvent(new CustomEvent('nex:route',{detail:fallback}))
}
export function backupMode(){return viaBackup}
export function switchRoute(other=!viaBackup){choose(other)}
export async function nexFetch(input,init){
 const request=new Request(input,init),u=new URL(request.url);
 if(u.origin!==origin)return fetch(request);
 const read=request.method==='GET'||request.method==='HEAD',blob=u.pathname.startsWith('/storage/');
 const first=viaBackup;
 const once=async relay=>{
  const ctrl=new AbortController(),cancel=()=>ctrl.abort();
  if(request.signal.aborted)ctrl.abort();
  else request.signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,blob?95000:read&&relay===first?5200:21000);
  try{
   const url=relay?backup+u.pathname+u.search:request.url;
   const opts={method:request.method,headers:request.headers,signal:ctrl.signal,credentials:'omit',cache:'no-store',redirect:'error',keepalive:request.keepalive||u.pathname.endsWith("/rpc/nex_pulse")};
   if(!read&&(request.body!=null||init?.body!=null||request.headers.has('content-type')))opts.body=await request.arrayBuffer();
   const res=await fetch(url,opts);
   if(res.status>=500&&read&&relay===first)throw Error('server');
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
  const res=await once(!first);if(res.status<500&&viaBackup===first)choose(!first);return res
 }
}
