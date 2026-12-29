// The official channel is loaded from Supabase after authentication.
// No browser-side content or role can grant publishing permission.
export const channel={id:'nex-official',name:'NEX NEWS',verified:true,description:'Официальный канал мессенджера NEX. Здесь будут публиковаться новости, обновления и анонсы.'};
export const posts=[];
// Old release rows repeated the entire archive below their own text.
function releaseText(p){
 const text=p.body||'';
 return /^NEX 0\.\d+\.\d+ · /.test(p.title)?text.split('\n\nПредыдущие обновления\n\n')[0]:text
}
export function replacePosts(rows){
  posts.splice(0,posts.length,...rows.map(p=>({id:String(p.id),title:p.title||'',body:releaseText(p),photo_version:p.photo_version,art:p.art===true,created_at:p.created_at,date:new Date(p.created_at).toLocaleDateString('sv-SE')})));
}
