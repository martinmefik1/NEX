import { createClient } from "npm:@supabase/supabase-js@2.120.1";
const url=Deno.env.get("SUPABASE_URL")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=createClient(url,service,opts);
const allowedOrigin="https://martinmefik1.github.io";
const headers={"Access-Control-Allow-Origin":allowedOrigin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const randomHex=(n:number)=>hex(crypto.getRandomValues(new Uint8Array(n)));
async function digest(s:string){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))))}
const uuid=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const validToken=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{48}$/i.test(s);
async function limit(key:string,max:number,minutes:number){
 const r=await admin.rpc("nex_rate_limit",{p_key:key,p_bucket:Math.floor(Date.now()/(minutes*60000)),p_max:max});
 return !r.error&&r.data===true;
}
async function actor(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return null;
 const client=createClient(url,anon,{...opts,global:{headers:{Authorization:"Bearer "+token}}});
 const auth=await client.auth.getUser(token);if(auth.error||!auth.data.user||auth.data.user.is_anonymous)return null;
 // Database RLS is authoritative for MFA and complete profile access.
 const profile=await client.from("nex_profiles").select("id,username").eq("id",auth.data.user.id).maybeSingle();
 if(profile.error||!profile.data)return null;
 return auth.data.user;
}
function makeCodes(){return Array.from({length:3},()=>randomHex(16).toUpperCase().match(/.{1,8}/g)!.join("-"));}
const codeHash=(code:string)=>digest(code.toLowerCase().replace(/[-\s]/g,""));
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==allowedOrigin)return reply({error:"origin"},403);
 try{
  const raw=await req.text();if(raw.length>4096)return reply({error:"request"},413);
  const x=JSON.parse(raw);
  if(!x||typeof x.action!=="string")return reply({error:"request"},400);
  const ip=await digest((req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim());
  switch(x.action){
   case "codes": {
    const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
    const existing=await admin.from("nex_recovery_codes").select("used_at").eq("user_id",u.id);
    if(existing.error)throw Error("recovery read");
    if(existing.data.length)return reply({remaining:existing.data.filter(c=>!c.used_at).length});
    const codes=makeCodes(),hashes=await Promise.all(codes.map(codeHash));
    const r=await admin.rpc("nex_issue_codes",{p_user:u.id,p_digests:hashes});
    if(r.error)throw Error("recovery issue");
    return reply(r.data?{codes,remaining:3}:{remaining:3});
   }
   case "regenerate": {
    const u=await actor(req);if(!u||!u.email)return reply({error:"unauthorized"},401);
    if(typeof x.password!=="string"||x.password.length>256||!(await limit("rotate:"+u.id,6,10)))return reply({error:"rate"},429);
    const client=createClient(url,anon,opts);
    const proof=await client.auth.signInWithPassword({email:u.email,password:x.password});
    if(proof.error||proof.data.user?.id!==u.id)return reply({error:"invalid_password"},400);
    // This temporary password-only session never leaves the server.
    await client.auth.signOut({scope:"local"});
    const codes=makeCodes(),hashes=await Promise.all(codes.map(codeHash));
    const r=await admin.rpc("nex_replace_codes",{p_user:u.id,p_digests:hashes});
    if(r.error||!r.data)throw Error("rotate");
    return reply({codes,remaining:3});
   }
   case "recover": {
    const username=String(x.username||"").trim().toLowerCase().replace(/^@/,"");
    const code=String(x.code||"").trim().toLowerCase().replace(/[-\s]/g,"");
    if(!/^[a-z0-9_]{3,24}$/.test(username)||!(/^[0-9a-f]{32}$/).test(code)||typeof x.password!=="string"||x.password.length<8||x.password.length>72)return reply({error:"invalid"},400);
    if(!(await limit("recover-ip:"+ip,15,10))||!(await limit("recover-user:"+await digest(username),8,10)))return reply({error:"rate"},429);
    const r=await admin.rpc("nex_claim_code",{p_username:username,p_digest:await digest(code)});
    if(r.error)throw Error("claim");
    if(!r.data)return reply({error:"invalid_code"},400);
    const change=await admin.auth.admin.updateUserById(r.data,{password:x.password});
    if(change.error)return reply({error:"reset_failed"},500);
    // Codes only reset password: they neither remove TOTP factors nor issue an authenticated session.
    return reply({ok:true});
   }
   case "pair_create": {
    if(!uuid(x.id)||!validToken(x.scan)||!validToken(x.pc))return reply({error:"invalid"},400);
    if(!(await limit("pair-create:"+ip,30,10)))return reply({error:"rate"},429);
    let publicKey=null;
    if(x.public_key){
      const k=x.public_key;
      if(k.kty!=="RSA"||typeof k.n!=="string"||! /^[A-Za-z0-9_-]{342}$/.test(k.n)||k.e!=="AQAB")return reply({error:"invalid"},400);
      publicKey={kty:"RSA",n:k.n,e:k.e};
      await crypto.subtle.importKey("jwk",publicKey,{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
    }
    await admin.from("nex_pair_requests").delete().lt("expires_at",new Date().toISOString());
    const r=await admin.from("nex_pair_requests").insert({id:x.id,scan_hash:await digest(x.scan),pc_hash:await digest(x.pc),pc_public_key:publicKey});
    if(r.error)throw Error("pair create");
    return reply({ok:true});
   }
   case "pair_approve": {
    const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
    if(!uuid(x.id)||!validToken(x.scan))return reply({error:"invalid"},400);
    if(!u.email||typeof x.password!=="string"||!x.password||x.password.length>256)return reply({error:"invalid_password"},400);
    if(!(await limit("pair-proof:"+u.id,6,10)))return reply({error:"rate"},429);
    const scanHash=await digest(x.scan);
    const request=await admin.from("nex_pair_requests").select("pc_public_key").eq("id",x.id).eq("scan_hash",scanHash).is("approved_user",null).gt("expires_at",new Date().toISOString()).maybeSingle();
    if(request.error||!request.data)return reply({error:"expired"},400);
    const client=createClient(url,anon,opts);
    const proof=await client.auth.signInWithPassword({email:u.email,password:x.password});
    if(proof.error||proof.data.user?.id!==u.id||!proof.data.session)return reply({error:"invalid_password"},400);
    let transferred=false;
    try{
      let sealed=null;
      if(request.data.pc_public_key){
        // The new session is encrypted to the desktop's ephemeral public key, not stored in plaintext.
        const rsa=await crypto.subtle.importKey("jwk",request.data.pc_public_key,{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
        const bytes=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
        const aes=await crypto.subtle.importKey("raw",bytes,"AES-GCM",false,["encrypt"]);
        const clear=new TextEncoder().encode(JSON.stringify({access_token:proof.data.session.access_token,refresh_token:proof.data.session.refresh_token}));
        const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(x.id)},aes,clear);
        const wrapped=await crypto.subtle.encrypt({name:"RSA-OAEP"},rsa,bytes);
        const b64=(buffer:ArrayBuffer|Uint8Array)=>btoa(String.fromCharCode(...new Uint8Array(buffer)));
        sealed={key:b64(wrapped),iv:b64(iv),data:b64(encrypted)};
      }
      const r=await admin.from("nex_pair_requests").update({approved_user:u.id,sealed_session:sealed}).eq("id",x.id).eq("scan_hash",scanHash).is("approved_user",null).gt("expires_at",new Date().toISOString()).select("id").maybeSingle();
      if(r.error)throw Error("pair approve");
      if(!r.data)return reply({error:"expired"},400);
      transferred=!!sealed;
      return reply({ok:true,session:transferred});
    }finally{
      if(!transferred)await client.auth.signOut({scope:"local"});
    }
   }
   case "pair_poll": {
    if(!uuid(x.id)||!validToken(x.pc))return reply({error:"invalid"},400);
    const pcHash=await digest(x.pc);
    const r=await admin.from("nex_pair_requests").select("approved_user").eq("id",x.id).eq("pc_hash",pcHash).gt("expires_at",new Date().toISOString()).maybeSingle();
    if(r.error)throw Error("pair select");
    if(!r.data)return reply({error:"expired"},400);
    if(!r.data.approved_user)return reply({pending:true});
    const del=await admin.from("nex_pair_requests").delete().eq("id",x.id).eq("pc_hash",pcHash).eq("approved_user",r.data.approved_user).gt("expires_at",new Date().toISOString()).select("approved_user,sealed_session").maybeSingle();
    if(del.error||!del.data)return reply({error:"expired"},400);
    if(del.data.sealed_session)return reply({sealed:del.data.sealed_session});
    // Compatibility for earlier desktop clients; no session token is sent to them.
    const u=await admin.auth.admin.getUserById(del.data.approved_user);
    if(u.error||!u.data.user.email)return reply({error:"expired"},400);
    return reply({email:u.data.user.email});
   }
   case "contacts_status": {
    const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
    const r=await admin.from("nex_contact_phones").select("phone,visible").eq("user_id",u.id).maybeSingle();
    if(r.error)throw Error("contacts status");
    const verified=!!r.data&&!!u.phone_confirmed_at&&r.data.phone===String(u.phone||"").replace(/[^0-9]/g,"");return reply({published:verified&&r.data?.visible===true,canRestore:verified});
   }
   case "contacts_confirm": {
    const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
    if(typeof x.phone!=="string"||!/^\+[1-9][0-9]{7,14}$/.test(x.phone)||typeof x.code!=="string"||!/^\d{6}$/.test(x.code))return reply({error:"invalid"},400);
    if(!(await limit("contact-confirm:"+u.id,8,10)))return reply({error:"rate"},429);
    const token=req.headers.get("authorization")!.slice(7);
    const client=createClient(url,anon,{...opts,global:{headers:{Authorization:"Bearer "+token}}});
    const result=await client.auth.verifyOtp({phone:x.phone,token:x.code,type:"phone_change"});
    const verified=result.data.user,phone=x.phone.slice(1);
    if(result.error||verified?.id!==u.id||!verified.phone_confirmed_at||String(verified.phone||"").replace(/[^0-9]/g,"")!==phone)return reply({error:"invalid_code"},400);
    const saved=await admin.from("nex_contact_phones").upsert({user_id:u.id,phone,visible:true,confirmed_at:new Date().toISOString()},{onConflict:"user_id"});
    if(saved.error)return reply({error:"phone_conflict"},400);
    return reply({ok:true});
   }
   case "contacts_hide": {
    const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
    const r=await admin.from("nex_contact_phones").update({visible:false}).eq("user_id",u.id);
    if(r.error)throw Error("contacts hide");return reply({ok:true});
   }
   case "contacts_show": {
    const u=await actor(req);if(!u||!u.phone_confirmed_at)return reply({error:"unauthorized"},401);
    const r=await admin.from("nex_contact_phones").update({visible:true}).eq("user_id",u.id).eq("phone",String(u.phone||"").replace(/[^0-9]/g,"")).select("user_id").maybeSingle();
    if(r.error||!r.data)return reply({error:"invalid"},400);return reply({ok:true});
   }
   case "contacts_lookup": {
    const u=await actor(req);if(!u)return reply({error:"unauthorized"},401);
    if(!Array.isArray(x.phones)||x.phones.length<1||x.phones.length>30||!x.phones.every((p:unknown)=>typeof p==="string"&&/^\+[1-9][0-9]{7,14}$/.test(p)))return reply({error:"invalid"},400);
    if(!(await limit("contact-lookup:"+u.id,5,15))||!(await limit("contact-lookup-ip:"+ip,15,15)))return reply({error:"rate"},429);
    const r=await admin.rpc("nex_match_contacts",{p_viewer:u.id,p_phones:x.phones.map((p:string)=>p.slice(1))});
    if(r.error)throw Error("contacts lookup");return reply({people:r.data||[]});
   }
   default:return reply({error:"request"},400);
  }
 }catch(_err){return reply({error:"server"},500)}
});
