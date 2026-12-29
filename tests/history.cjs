const assert=require('node:assert/strict');
exports.fixture=`
window.largeHistory=async()=>{
 const original=sb.from,origRPC=sb.rpc;
 document.addEventListener('error',e=>{
  if(e.target.tagName==='AUDIO')window.mediaQA=[e.target.error?.code,e.target.error?.message]
 },true);
 const script=['Мы на месте!','Только вышла, буду через пять минут','Отлично, ждём у входа','Скинь точку на карте','Уже вижу вас 👋','Тогда заходим?','Да, пошли!','Иду за кофе, тебе взять?','Капучино, спасибо','Окей ☕'];
 const records=Array.from({length:1230},(_,i)=>({
  id:'r'+String(i).padStart(4,'0'),sender_id:i%2?'me':'p1',recipient_id:i%2?'p1':'me',
  body:i===88?'Жду у фонтана в шесть':script[i%script.length],
  created_at:new Date(Date.now()-Math.floor((1230-i)/3)*60000).toISOString()
 }));
 records[88].pinned_at=postTime;records.at(-1).reply_id='r0088';
 const historyMe=window.historyMe={reads:[],bad:false};
 sb.rpc=(name,p)=>{if(name==='nex_read')historyMe.reads.push(p.mid);return origRPC(name,p)};
 sb.from=name=>{
  const q=original(name);
  if(name!=='nex_messages')return q;
  let recordsHere=[...records],asc=false,limit=500;
  q.order=(k,opt)=>{asc=opt.ascending;return q};
  q.limit=n=>{limit=n;return q};
  q.eq=(k,v)=>{recordsHere=recordsHere.filter(r=>r[k]===v);return q};
  q.or=expr=>{
   if(!expr.includes('sender_id.eq.me,recipient_id.eq.p1')||!expr.includes('sender_id.eq.p1,recipient_id.eq.me'))historyMe.bad=true;
   const hit=expr.match(/id[.](lt|gt|gte|lte)[.](r[0-9]+)/);
   if(hit){
    const [,op,value]=hit;
    recordsHere=recordsHere.filter(m=>op==='lt'?m.id<value:op==='lte'?m.id<=value:op==='gt'?m.id>value:m.id>=value)
   }
   return q
  };
  q.not=()=>{recordsHere=recordsHere.filter(m=>m.pinned_at);return q};
  q.maybeSingle=async()=>({data:recordsHere[0]});
  q.then=resolve=>resolve({data:(asc?recordsHere:recordsHere.reverse()).slice(0,limit)});
  return q
 };
 historyMe.add=async()=>{
  const m={...records.at(-1),id:'r1230',sender_id:'p1',body:'Я тут!',unread:1,created_at:new Date().toISOString()};
  records.push(m);chats[0].last=m;renderChats();await loadThread()
 };
 historyMe.reset=async()=>{sb.from=original;sb.rpc=origRPC;chats[0].last=threadData.at(-1);await window.resetDialog()};
 await window.resetDialog()
};
`;
exports.run=async(page,shot)=>{
 await page.waitForSelector('.wave-toggle');
 await page.evaluate(()=>window.largeHistory());
 const box=page.locator('#private-scroll'),jump=page.locator('#latest-message');
 const last=page.locator('[data-message=r1229]');
 await last.waitFor();
 assert(await jump.isHidden());
 assert.equal(await page.locator('#private-messages > [data-message]').count(),100);
 await last.locator('[data-jump]').click();
 const pin=page.locator('[data-message=r0088]');
 await pin.waitFor();
 assert(await pin.evaluate(el=>el.getBoundingClientRect().top>120&&el.getBoundingClientRect().bottom<innerHeight-100));
 await jump.click();await last.waitFor();await page.locator('#pinned-bar').click();await pin.waitFor();
 await page.evaluate(()=>window.historyMe.add());
 await page.waitForSelector('#latest-message span:not([hidden])');
 assert.equal(await jump.innerText(),'1');
 assert.equal(await page.evaluate(()=>window.historyMe.reads.includes('r1230')),false);
 if(shot)await shot('older');
 const first=page.locator('[data-message=r0038]');
 const y=await box.evaluate(el=>{
  el.dispatchEvent(new WheelEvent('wheel',{deltaY:-90}));
  el.scrollTop=5;
  return document.querySelector('[data-message=r0038]').getBoundingClientRect().top
 });
 await page.waitForSelector('[data-message=r0000]');
 const anchored=async when=>{
  try{
   await page.waitForFunction(y=>{
    const el=document.querySelector('[data-message=r0038]');
    return el&&Math.abs(el.getBoundingClientRect().top-y)<3
   },y,{timeout:1750});
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   assert(Math.abs(y-await first.evaluate(n=>n.getBoundingClientRect().top))<3,when)
  }catch(error){
   console.log('History position',when,y,await box.evaluate(el=>({
    top:el.getBoundingClientRect().top,scroll:el.scrollTop,height:el.scrollHeight,
    added:el.querySelector('[data-message=r0022]')?.getBoundingClientRect().height,
    y:el.querySelector('[data-message=r0038]')?.getBoundingClientRect().top
   })));
   throw error
  }
 };
 await anchored('after prepend');
 await page.locator('[data-message=r0022]').evaluate(el=>el.style.height='400px');
 await anchored('after delayed media');
 await box.evaluate(el=>el.scrollTop=el.scrollHeight);
 await page.waitForSelector('[data-message=r0199]');
 await jump.click();
 await page.waitForFunction(()=>window.historyMe.reads.includes('r1230'));
 assert(await jump.isHidden());
 assert.equal(await box.evaluate(el=>Math.abs(el.scrollHeight-el.scrollTop-el.clientHeight)<3),true);
 await page.locator('#thread-find').click();
 await page.locator('.pulse-search').fill('фонтана');
 await page.locator('.history-results button').first().click();
 await page.waitForSelector('[data-message=r0088] mark');
 assert.equal(await page.evaluate(()=>window.historyMe.bad),false);
 await page.evaluate(()=>window.historyMe.reset());
 await page.waitForSelector('.wave-toggle').catch(async error=>{
  console.log('After history reset',await box.evaluate(el=>JSON.stringify({
   pos:el.scrollTop,client:el.clientHeight,height:el.scrollHeight,
   media:el.querySelector('.media-slot')?.outerHTML.slice(0,210),n:el.querySelectorAll('[data-message]').length,
   audio:window.mediaQA
  })));
  throw error
 });
 console.log('1,231 rows, quoted and pinned jumps, paging in both directions, late media anchor, unread count and search passed')
};


