const id=n=>'10000000-0000-4000-8000-00000000000'+n,ts=(day=0)=>new Date(Date.now()-day*86400000).toISOString();
const actor=id(1),user={id:actor,email:'test@example.invalid'},session={user,access_token:'test'},profile={...user,display_name:'Андрей',username:'andrey',avatar_url:'',profile_color:'blue'};
const profiles=[profile,{...profile,id:id(2),display_name:'Дима',username:'dima'},{...profile,id:id(3),display_name:'Илья',username:'ilya'}];
const convo=profiles.slice(1).map((person,i)=>({person,body:'Привет!',sender_id:person.id,recipient_id:actor,id:id(5+i),created_at:ts(i?31:1),unread:0}));
const logins=[{sid:id(7),confirmed:false,here:false,started:ts(),seen:false,agent:'Test'}];
const data=window.tables={nex_profiles:profiles,nex_conversations:convo,nex_dm_inbox:convo,nex_messages:convo.slice(0,1),nex_rooms:[],nex_saved:[],nex_thread_prefs:[],nex_chat_pictures:[],nex_profile_photos:[],nex_official_posts:[{id:2,title:'NEX 0.15.1 · Два',body:'Второй\n\nПредыдущие обновления\n\nРаньше',photo_version:'photo2',collected:false,created_at:ts(),gallery_size:8},{id:1,title:'Один',body:'Первый',photo_version:'photo1',collected:true,created_at:ts(3)}]};
window.online=false;window.signals={};window.logins=logins;window.rpcs=[];
class Query{
 constructor(table,rows){this.table=table;this.rows=rows}
 select(){return this}
 order(){return this}
 limit(n){this.rows=this.rows.slice(0,n);return this}
 eq(k,v){if(Array.isArray(this.rows))this.rows=this.rows.filter(x=>String(x[k])===String(v));return this}
 maybeSingle(){return this.single()}
 single(){if(Array.isArray(this.rows))this.rows=this.rows[0]||null;return this}
 in(k,a){this.rows=this.rows.filter(x=>a.includes(x[k]));return this}
 neq(){return this}gt(){return this}is(){return this}or(){return this}ilike(){return this}not(){return this}
 insert(o){const rows=Array.isArray(o)?o:[o];this.rows=rows.map(x=>({actor,id:crypto.randomUUID(),created_at:ts(),...x}));(data[this.table]??=[]).unshift(...this.rows);return this}
 upsert(o){return this.insert(o)}
 delete(){this.removing=true;return this}
 then(a,b){if(this.removing)data[this.table]=data[this.table].filter(x=>!this.rows.includes(x));return Promise.resolve({data:this.rows,error:null}).then(a,b)}
}
export function createClient(){
 return {auth:{
 onAuthStateChange:fn=>setTimeout(()=>fn('INITIAL_SESSION',session),1),
 getSession:async()=>({data:{session}}),getUser:async()=>({data:{user}}),mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{}}),listFactors:async()=>({data:{totp:[]}})}
 },channel(){return{on(t,{table},cb){window.signals[table]=cb;return this},subscribe(fn){fn('SUBSCRIBED');return this}}},
 from:table=>new Query(table,data[table]||[]),
 rpc:(n,opt={})=>{
 window.rpcs.push([n,opt]);
 let r=[];
 if(n==='nex_devices'){
  if(opt.decision==='seen'){logins[0].seen=true;r={seen:true}}else r={sessions:structuredClone(logins)}
 }
 if(n==='nex_online')r=window.online?[{person:id(2)}]:[];
 if(n==='nex_visit')r=[{online:window.online}];
 if(n==='nex_code_state')r=[{issued:true,remaining:3}];
 if(n==='nex_save_profile')Object.assign(profile,opt.details);
 if(n==='nex_rtc'){
   r=null;if(opt.op==='incoming'&&window.ringing){window.ringing=false;r={room:crypto.randomUUID(),ring:true,inviter:id(2),video:false,remaining:30000}}
   if(['start','accept'].includes(opt.op))r={rev:0,people:[{id:actor},{id:id(2),name:'Дима'}],room:opt.rid,links:[]}
 }
 return new Query(n,r)
 }}
}
navigator.mediaDevices.enumerateDevices=async()=>window.noDevices?[]:[['phone','Receiver'],['loud','Speaker'],['air','AirPods']].map(([deviceId,label])=>({kind:'audiooutput',deviceId,label}));
HTMLMediaElement.prototype.setSinkId=async function(id){this.dataset.testSink=id};
