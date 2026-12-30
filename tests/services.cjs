const fs=require('node:fs'),assert=require('node:assert/strict');
const site='https://nex.invalid/',code='12345678-1000-4000-8010-123456789012',link=site+'?service='+code;
module.exports=async function services(browser,webkit){
 // Two isolated sessions and a common test store. Never talk to the live database.
 const errors=[],cards={},near=[];
 function api(owner,{op,x}){
  let c=cards[x.kind];
  if(op==='list')return c?[{...c,published:!!c.share_code,total:c.commands?.length||0}]:[];
  if(op==='get')return c;
  if(op==='save')return cards[x.kind]={...x,id:x.kind,version:1,slots:[]};
  if(op==='slots'){c.slots=x.slots.map((s,i)=>({...s,id:i+1}));return c}
  if(op==='publish'){c.share_code=code;return c}
  if(op==='hide'){c.share_code=null;return c}
  if(op==='cancel'){cards.business.slots.find(s=>s.id===x.slot).name='';return true}
  if(op==='mine')return cards.business.slots.filter(s=>s.name);
  if(op==='near'){near.push(x.action);return {code,peers:[]}}
  c=Object.values(cards).find(a=>a.share_code===x.code);
  if(!c)throw Error('unavailable');
  if(op==='ask')return {reply:c.commands.find(a=>a.command===x.command.toLowerCase())?.reply};
  if(op==='book')c.slots.find(s=>s.id===x.slot).name='Дима';
  return {...c,username:'andrey',own:owner,commands:c.commands?.map(a=>a.command),slots:c.slots.map(({id,begins,service,name})=>({id,begins,service,mine:!!name}))}
 }
 async function start(owner){
  const page=await browser.newPage({viewport:owner?{width:1280,height:840}:{width:375,height:812},isMobile:!owner,hasTouch:!owner,serviceWorkers:'block',timezoneId:owner?'Europe/Moscow':'Asia/Yekaterinburg',colorScheme:owner?'light':'dark'});
  page.setDefaultTimeout(5800);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack?.slice(0,320))});
  await page.exposeFunction('testService',opts=>{try{return {data:api(owner,opts)}}catch(e){return {error:{message:e.message}}}});
  await page.route(/^https?:/,r=>{
   const url=new URL(r.request().url()),file=url.pathname.slice(1)||'index.html';
   if(url.origin!=='https://nex.invalid'||file.includes('..')||!fs.existsSync(file))return r.abort();
   if(file==='vendor/supabase-js.js'){
    let js=fs.readFileSync('tests/mock-session.mjs','utf8').replace('window.rpcs.push([n,opt]);',"if(n==='nex_workspace'||n==='nex_services')return window.testService(opt);window.rpcs.push([n,opt]);");
    if(!owner)js=js.replace('const actor=id(1)','const actor=id(8)').replace("username:'andrey'","username:'dima_test'");
    return r.fulfill({contentType:'text/javascript',body:js})
   }
   return r.fulfill({path:file})
  });
  await page.addInitScript(()=>{
   localStorage.setItem('nex.seen.update','never');localStorage.setItem('nex.storage.choice.1','required');
   localStorage.setItem('nex.service.10000000-0000-4000-8000-000000000001.bot',JSON.stringify([{name:'Мастерская',command:'/цены',reply:'Диагностика · 1 000 ₽'}]))
  });
  return page
 }
 const a=await start(true),b=await start(false);
 const top=p=>p.locator('dialog.ws-panel[open]').last();
 const button=(p,name)=>top(p).locator('.ws-content').getByRole('button',{name,exact:true}).first();
 const click=(p,t)=>button(p,t).click();
 const close=p=>top(p).locator('.dismiss').click();
 const shot=async(p,key)=>{
  assert(await top(p).evaluate(d=>d.scrollWidth<=d.clientWidth+1),'mobile dialog overflow');
  if(!webkit)return;
  const data=(await p.screenshot({type:'jpeg',quality:74})).toString('base64');
  for(let i=0;i<data.length;i+=3200)console.log('NEXSHOT-'+key+' '+data.slice(i,i+3200))
 };
 try{
  await a.goto(site);await a.waitForSelector('.real-chat');
  await a.click('.mobile-nav [data-action=settings]');await a.click('#settings-panel [data-nex=services17]');
  await a.locator('.nx-app button').filter({hasText:'Business'}).click();
  await click(a,'Создать карточку');
  await top(a).getByLabel('Название').fill('Мастерская');
  await top(a).getByLabel('График').fill('Ежедневно с 10 до 22');
  await top(a).getByLabel('Услуги и цены').fill('Диагностика · 1 000 ₽');
  await click(a,'Сохранить');await click(a,'＋ Время');
  await top(a).getByLabel('Услуга и цена').fill('Диагностика');
  const next=new Date(Date.now()+7*86400000).toISOString().slice(0,10)+'T12:00';
  await top(a).locator('[type=datetime-local]').fill(next);
  await top(a).getByLabel('Количество окон').fill('8');
  await top(a).getByLabel('Интервал, минут').fill('240');
  await click(a,'Добавить');await click(a,'Открыть');await click(a,'Создать ссылку');
  await button(a,'В чат').waitFor();
  await click(a,'QR');await a.waitForFunction(()=>document.querySelector('.ws-code')?.naturalWidth>0);await close(a);
  await b.goto(link);await button(b,'Записаться').waitFor();
  assert.equal(await b.evaluate(()=>location.search),'');
  assert.match(await top(b).innerText(),/14:00/);
  await top(b).locator('.ws-select').selectOption({index:1});
  assert.equal(await top(b).locator('.ws-entry').count(),3);
  await click(b,'Записаться');await click(b,'Подтвердить');
  await top(b).getByText('Вы записаны').waitFor();await shot(b,'book');
  assert.equal(await top(b).locator('.ws-entry').count(),3);
  await top(b).locator('.ws-select').selectOption({index:2});
  assert.equal(await top(b).locator('.ws-entry').count(),5);
  await top(a).getByRole('button',{name:'Обновить'}).click();await top(a).getByText('Занято · 1').waitFor();
  await b.reload();await b.waitForSelector('.real-chat');
  await b.click('.mobile-nav [data-action=settings]');await b.click('#settings-panel [data-nex=services17]');
  await b.locator('.nx-app button').filter({hasText:'Business'}).click();await click(b,'Мои записи');
  await button(b,'Отменить').waitFor();assert.match(await top(b).innerText(),/14:00/);
  await b.goto(link);await top(b).getByText('Вы записаны').waitFor();
  await click(b,'Отменить');await click(b,'Отменить запись');
  await top(b).getByText('Вы записаны').waitFor({state:'hidden'});
  await top(a).getByRole('button',{name:'Обновить'}).click();await top(a).getByText('Занято · 0').waitFor();
  await click(a,'Закрыть');await click(a,'Закрыть доступ');
  await button(a,'Отправить текст').waitFor();await close(a);
  await a.locator('.nx-app button').filter({hasText:'Bots'}).click();
  await click(a,'Импортировать · Мастерская');
  await click(a,'＋ Команда');
  await top(a).locator('.ws-command input').last().fill('/адрес');
  await top(a).locator('.ws-command textarea').last().fill('Москва');
  await click(a,'Сохранить бота');await click(a,'/цены');await top(a).getByText('Диагностика · 1 000 ₽').waitFor();
  await click(a,'Открыть');await click(a,'Создать ссылку');await button(a,'В чат').waitFor();
  await close(b);
  await b.evaluate(async url=>{
   const {rich}=await import('./studio.js?v=180');document.body.insertAdjacentHTML('beforeend',rich(url));
   document.body.lastElementChild.click()
  },link);
  await click(b,'/цены');await top(b).getByText('Диагностика · 1 000 ₽').waitFor();await shot(b,'bot');
  await click(a,'Закрыть');await click(a,'Закрыть доступ');await button(a,'Открыть').waitFor();
  await click(b,'/адрес');await top(b).getByText(/ссылка устарела/).waitFor();
  assert(await b.evaluate(async url=>{
   const {serviceCode}=await import('./workspace.js?v=180');
   return !serviceCode(url.replace('nex.invalid','other.invalid'))&&!serviceCode(url.replace('nex.invalid','nex.invalid/path'))&&!serviceCode(url+'bad')
  },link));
  await b.goto(site+'?near='+code);await b.waitForSelector('.nx-fields input:not([readonly])');
  assert.equal(await b.locator('.nx-fields input:not([readonly])').inputValue(),code);
  assert.deepEqual(near,[]);
  await b.getByRole('button',{name:'Предложить обмен'}).click();
  await b.getByText('Ожидаем подтверждения').waitFor();
  assert.equal(near[0],'join');assert.deepEqual(errors,[]);
  console.log('Business across two time zones, day filter, My bookings and cancellation, bot import, chat link, revoked reply, Nearby consent passed',webkit)
 }catch(e){
  for(const p of [a,b])console.error('Current dialog',await top(p).innerText({timeout:500}).catch(()=>p.locator('body').innerText().then(x=>x.slice(-220))));
  throw e
 }finally{await a.close();await b.close()}
};
