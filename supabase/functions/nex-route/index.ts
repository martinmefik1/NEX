// Secondary hostname for the NEX client. Public key only, with the original user's JWT.
// The same project's API enforces authentication, rate limiting, storage policies and RLS.
const host = Deno.env.get('SUPABASE_URL')!;
const origin = 'https://martinmefik1.github.io';
const methods = ['GET','HEAD','POST','PATCH','PUT','DELETE'];
const pass = ['authorization','apikey','accept','content-type','content-profile','accept-profile','prefer','range','range-unit','x-upsert','cache-control','x-client-info','x-supabase-api-version','if-match','if-none-match','x-region','x-supabase-client-platform','x-supabase-client-platform-version','x-supabase-client-runtime','x-supabase-client-runtime-version'];
const common = {
 'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':methods.join(', ')+', OPTIONS',
 'Access-Control-Allow-Headers':pass.join(', '),'Access-Control-Expose-Headers':'content-range, range, x-nex-route, x-supabase-api-version, x-sb-error-code, retry-after',
 'Access-Control-Max-Age':'3600','Cache-Control':'no-store','Vary':'Origin','X-Nex-Route':'1','X-Content-Type-Options':'nosniff'
};
const response=(n:number)=>new Response(null,{status:n,headers:common});
Deno.serve(async req=>{
 if(req.headers.get('origin')!==origin)return response(403);
 if(req.method==='OPTIONS')return response(204);
 const u=new URL(req.url);
 const path=u.pathname.replace(/^\/(?:functions\/v1\/)?nex-route(?=\/)/,'');
 if(path==='/ready')return response(204);
 if(!methods.includes(req.method)||!req.headers.get('apikey')?.startsWith('sb_publishable_'))return response(403);
 if(!/^\/(?:rest\/v1\/(?:rpc\/)?nex_[a-z0-9_]+|auth\/v1\/(?:health|user|signup|token|logout|recover|verify|factors(?:\/[a-f0-9-]+(?:\/(?:challenge|verify))?)?)|functions\/v1\/nex-(?:security|push)|storage\/v1\/object\/(?:authenticated\/)?nex-(?:chat|stories)(?:\/[a-zA-Z0-9_-]+)*)$/.test(path))return response(404);
 const headers=new Headers({origin});
 for(const k of pass){const v=req.headers.get(k);if(v)headers.set(k,v)}
 const url=new URL(host);url.pathname=path;url.search=u.search;
 try{
  const result=await fetch(url,{headers,method:req.method,body:['GET','HEAD'].includes(req.method)?null:req.body,redirect:'error'});
  const out=new Headers(common);
  for(const key of ['content-type','content-range','range','x-supabase-api-version','x-sb-error-code','retry-after','etag']){
   const v=result.headers.get(key);if(v)out.set(key,v)
  }
  return new Response(result.body,{headers:out,status:result.status});
 }catch{return response(502)}
});
