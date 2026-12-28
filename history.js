// Windowed history. The cursor includes the ID because a batch of messages may
// share a timestamp. Every lookup is scoped to the current thread and its clear date.
export const pageSize=100;
export function historyQuery(db,account,c,cleared,edge=null,ascending=false,inclusive=false){
 const q=db.from(c.k==='room'?'nex_room_messages':'nex_messages').select('*');
 const filters=[];
 if(c.k==='room')q.eq('room_id',c.t);
 else filters.push('and(sender_id.eq.'+account+',recipient_id.eq.'+c.t+'),and(sender_id.eq.'+c.t+',recipient_id.eq.'+account+')');
 if(cleared)q.gt('created_at',cleared);
 if(edge){
  const op=ascending?'gt':'lt';
  filters.push('created_at.'+op+'.'+edge.created_at+',and(created_at.eq.'+edge.created_at+',id.'+op+(inclusive?'e':'')+'.'+edge.id+')')
 }
 if(filters.length)q.or(filters.length===1?filters[0]:'and('+filters.map(part=>'or('+part+')').join(',')+')');
 return q
}
export async function pageFrom(query,edge,ascending,size=pageSize,inclusive=false){
 const {data,error}=await query(edge,ascending,inclusive).order('created_at',{ascending}).order('id',{ascending}).limit(size+1);
 if(error)throw error;
 const rows=data.slice(0,size);
 return {rows:ascending?rows:rows.reverse(),more:data.length>size}
}
export async function threadWindow(query,window,step,target,previous,atBottom){
 const recent=async()=>{
  const page=await pageFrom(query,null,false);
  return {rows:page.rows,before:page.more,after:false}
 };
 if(step==='around'){
  const {data:item,error}=await query().eq('id',target).maybeSingle();
  if(error)throw error;
  if(!item||item.id!==target)return null;
  const [before,after]=await Promise.all([pageFrom(query,item,false,50),pageFrom(query,item,true,50)]);
  return {rows:[...before.rows,item,...after.rows],before:before.more,after:after.more}
 }
 if(step==='latest'||!previous.length)return recent();
 if(step==='before'){
  const page=await pageFrom(query,previous[0],false);
  return {rows:page.rows.concat(previous.slice(0,pageSize)),before:page.more,after:window.after||previous.length>pageSize}
 }
 if(step==='after'){
  const page=await pageFrom(query,previous.at(-1),true);
  return {rows:previous.slice(-pageSize).concat(page.rows),before:window.before||previous.length>pageSize,after:page.more}
 }
 // Preserve the reader's place when new messages arrive far below.
 if(window.after||(!atBottom&&previous.length>=pageSize)){
  const page=await pageFrom(query,previous[0],true,Math.max(pageSize,previous.length),true);
  return page.rows.length?{rows:page.rows,before:window.before,after:page.more}:recent()
 }
 const page=await pageFrom(query,null,false,Math.max(pageSize,previous.length));
 return {rows:page.rows,before:page.more,after:false}
}
