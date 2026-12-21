import {createClient} from "npm:@supabase/supabase-js@2.120.1";
import webpush from "npm:web-push@3.6.7";
const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=createClient(url,key,opts);
const origin="https://martinmefik1.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function validEndpoint(raw:unknown){
 if(typeof raw!=="string"||raw.length>2000)return false;
 try{const u=new URL(raw);const host=u.hostname.toLowerCase();return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&(
 host==="web.push.apple.com"||host.endsWith(".push.apple.com")||host==="fcm.googleapis.com"||host==="updates.push.services.mozilla.com"||host.endsWith(".notify.windows.com")
 );}catch{return false}
}
async function actor(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];if(!token)return null;
 const c=createClient(url,anon,{...opts,global:{headers:{Authorization:"Bearer "+token}}});
 const a=await c.auth.getUser(token);if(a.error||!a.data.user||a.data.user.is_anonymous)return null;
 const p=await c.from("nex_profiles").select("id").eq("id",a.data.user.id).maybeSingle();
 return p.error||!p.data?null:a.data.user;
}
async function config(){
 let r=await admin.from("nex_push_config").select("hook_secret,vapid_public,vapid_private").eq("id",true).single();
 if(r.error)throw Error("config");
 if(!r.data.vapid_public){
  const k=webpush.generateVAPIDKeys();
  const w=await admin.from("nex_push_config").update({vapid_public:k.publicKey,vapid_private:k.privateKey}).eq("id",true).is("vapid_public",null);
  if(w.error)throw Error("config update");
  r=await admin.from("nex_push_config").select("hook_secret,vapid_public,vapid_private").eq("id",true).single();if(r.error)throw Error("config read");
 }
 return r.data;
}
async function deliver(req:Request,x:any){
 if(!uuid(x.id)||!["dm","room"].includes(x.kind))return reply({error:"invalid"},400);
 // Do not generate any keys or fetch message contents for unauthenticated callers.
 const hook=await admin.from("nex_push_config").select("hook_secret").eq("id",true).single();
 if(hook.error||req.headers.get("x-nex-hook")!==hook.data.hook_secret)return reply({error:"unauthorized"},401);
 const table=x.kind==="dm"?"nex_messages":"nex_room_messages";
 const msg=await admin.from(table).select("*").eq("id",x.id).maybeSingle();if(msg.error||!msg.data)return reply({error:"not_found"},404);
 const m=msg.data;
 const person=await admin.from("nex_profiles").select("display_name").eq("id",m.sender_id).maybeSingle();if(person.error)throw Error("sender");
 const sender=person.data?.display_name||"Участник NEX";
 let users:string[],title=sender,target="dm:"+m.sender_id;
 if(x.kind==="room"){
  const room=await admin.from("nex_rooms").select("title,kind").eq("id",m.room_id).maybeSingle();if(room.error||!room.data)return reply({error:"not_found"},404);
  const members=await admin.from("nex_room_members").select("user_id").eq("room_id",m.room_id).neq("user_id",m.sender_id).limit(1000);
  if(members.error)throw Error("members");
  users=members.data.map(m=>m.user_id);title=room.data.title;target="room:"+m.room_id;
 }else users=[m.recipient_id];
 if(!users.length)return reply({sent:0});
 const skipped=await admin.from("nex_thread_prefs").select("actor").eq("kind",x.kind)
  .eq("target",x.kind==="room"?m.room_id:m.sender_id).eq("muted",true).in("actor",users);
 if(skipped.error)throw Error("notification preferences");
 const silent=new Set(skipped.data.map(row=>row.actor));
 users=users.filter(id=>!silent.has(id));
 if(!users.length)return reply({sent:0});
 const visible=await admin.rpc("nex_visible_users",{people:users});
 if(!visible.error){
  const active=new Set((visible.data??[]).map((row:{actor:string})=>row.actor));
  users=users.filter(id=>!active.has(id));
  if(!users.length)return reply({sent:0});
 }
 const subscriptions=await admin.from("nex_push_subscriptions").select("endpoint,p256dh,auth_key,preview,foreground_until").in("user_id",users).limit(1000);
 if(subscriptions.error)throw Error("subscriptions");
 if(!subscriptions.data.length)return reply({sent:0});
 const c=await config();let sent=0,failed=0;
 const options={TTL:3600,urgency:"high" as const,vapidDetails:{subject:"https://martinmefik1.github.io/NEX/",publicKey:c.vapid_public,privateKey:c.vapid_private},timeout:6000};
 // Small batches limit outbound resource usage.
 for(let i=0;i<subscriptions.data.length;i+=20){
  await Promise.all(subscriptions.data.slice(i,i+20).map(async s=>{
   if(!validEndpoint(s.endpoint))return;
   if(s.foreground_until && Date.parse(s.foreground_until)>Date.now())return;
   const preview=m.hidden_body?"Скрытое сообщение":m.media==="round"?"Видеокружок":m.media==="voice"?"Голосовое сообщение":m.media==="photo"?(m.body&&m.body!=="Фотография"?"Фото · "+m.body:"Фотография"):m.media==="file"?"Файл · "+m.body:String(m.body).startsWith("Стикер · ")?"Стикер":String(m.body);
   const body=s.preview?(x.kind==="room"?sender+": ":"")+preview.slice(0,200):"Новое сообщение";
   const payload=JSON.stringify({title:s.preview?title:"NEX",body,target,tag:"nex-"+m.id});
   try{
    await webpush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth_key}},payload,options);sent++;
   }catch(e:any){
    failed++;
    if(e?.statusCode===404||e?.statusCode===410)await admin.from("nex_push_subscriptions").delete().eq("endpoint",s.endpoint);
   }
  }));
 }
 return reply({sent,failed});
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"origin"},403);
 try{
  const raw=await req.text();if(raw.length>8192)return reply({error:"request"},413);const x=JSON.parse(raw);
  if(x?.action==="deliver")return await deliver(req,x);
  const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
  if(x?.action==="key"){const c=await config();return reply({publicKey:c.vapid_public})}
  if(x?.action==="subscribe"){
   const s=x.subscription,p=s?.keys?.p256dh,a=s?.keys?.auth;
   if(!validEndpoint(s?.endpoint)||typeof p!=="string"||!/^[-_A-Za-z0-9]{87,88}$/.test(p)||typeof a!=="string"||!/^[-_A-Za-z0-9]{22,24}$/.test(a))return reply({error:"invalid"},400);
   const count=await admin.from("nex_push_subscriptions").select("endpoint",{count:"exact",head:true}).eq("user_id",u.id).neq("endpoint",s.endpoint);
   if(count.error||Number(count.count)>=8)return reply({error:"limit"},429);
   const r=await admin.from("nex_push_subscriptions").upsert({endpoint:s.endpoint,user_id:u.id,p256dh:p,auth_key:a,preview:x.preview!==false});
   if(r.error)throw Error("subscribe");return reply({ok:true});
  }
  if(x?.action==="unsubscribe"){
   if(!validEndpoint(x.endpoint))return reply({error:"invalid"},400);
   const r=await admin.from("nex_push_subscriptions").delete().eq("endpoint",x.endpoint).eq("user_id",u.id);
   if(r.error)throw Error("unsubscribe");return reply({ok:true});
  }
  return reply({error:"request"},400);
 }catch{return reply({error:"server"},500)}
});
