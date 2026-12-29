const assert=require('node:assert/strict');
const fs=require('node:fs');
// Exercise the real entry point, with an in-memory client. No real sessions or external requests.
module.exports=async function personal(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:840},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 const errors=[];
 page.on('console',m=>{if(m.text().startsWith('QA '))console.log(m.text().slice(0,200))});
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack?.slice(0,320))});
 page.setDefaultTimeout(4600);
 await page.route(/^https?:/,r=>{
  const u=new URL(r.request().url());
  if(u.origin!=='https://nex.invalid')return r.abort();
  const file=u.pathname.slice(1)||'index.html';
  if(file==='vendor/supabase-js.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('tests/mock-session.mjs','utf8')});
  if(file.includes('..')||!fs.existsSync(file))return r.abort();
  return r.fulfill({path:file})
 });
 await page.addInitScript(()=>{
  document.addEventListener('change',e=>{if(e.target.type==='file')console.log('QA input',e.target.files?.[0]?.type,e.target.files?.[0]?.size)},true);
  document.addEventListener('error',e=>{if(e.target.tagName==='IMG')console.log('QA image error',e.target.src.slice(0,16))},true);
  new MutationObserver(()=>{const msg=document.querySelector('#float-hint');if(msg&&!msg.dataset.qa){msg.dataset.qa=1;console.log('QA hint',msg.textContent)}}).observe(document,{subtree:true,childList:true});
  localStorage.setItem('nex.seen.update','never');localStorage.setItem('nex.storage.choice.1','required')
 });
 const click=s=>page.click(s),wait=s=>page.waitForSelector(s),el=s=>page.locator(s);
 try{
  await page.goto('https://nex.invalid/');
  await wait('.real-chat');
  await page.waitForFunction(()=>document.querySelectorAll('#posts .post').length===2);
  assert(!(await el('#posts').textContent()).includes('Раньше'));
  assert.equal(await el('#posts .post-album span').count(),0);
  assert.equal(await el('#posts .post-album img').count(),2);
  await wait('#service-unread');
  await click('#service-row');
  await page.waitForFunction(()=>logins[0].seen);
  assert(!await page.evaluate(()=>logins[0].confirmed));
  assert(await el('#service-unread').isHidden());
  if(mobile){await click('.service-channel .back');await wait('#service-row')}else await click('#channel-row');
  await click('#service-row');
  assert.equal(await el('#login-checks article').count(),0);
  if(mobile){await click('.service-channel .back');await wait('#channel-row')}
  await click('.mobile-nav [data-action=settings]');
  assert.equal(await el('#settings-panel [data-nex=saved]').count(),0);
  await click('#settings-panel [data-action=flow]');
  await click('#settings-panel .modal-head button:last-child');
  await click('#settings-panel [data-nex=devices]');
  await click('#account-content [data-nex=security]');
  await click('#account-content .modal-head button:last-child');
  await wait('#other-devices');
  await click('#account-content .modal-head button:first-child');
  await click('#settings-panel .modal-head button:last-child');
  console.log('Private login read without approval, separate news, settings depth OK',mobile);
  await click('[data-nex=find]');await click('[data-nex=create-group]');
  assert.equal(await el('.member-search').count(),0);
  await page.fill('#nex-create-room input[name=title]','Моя группа');
  await click('#nex-create-room [type=submit]');
  assert.equal(await el('.pick-person input').count(),1);
  await click('.pick-person input');
  await click('#account-content [data-nex=group-details]');
  assert.equal(await el('#nex-create-room input[name=title]').inputValue(),'Моя группа');
  await click('#nex-create-room [type=submit]');
  assert(await el('.pick-person input').isChecked());
  await click('#nex-create-room [type=submit]');
  await wait('#private-workspace #peer-name');
  assert.equal(await page.evaluate(()=>tables.nex_room_members.length),1);
  if(mobile)await click('#private-workspace .back');
  await el('.real-chat[data-nex=saved]').dispatchEvent('contextmenu',{clientX:130,clientY:180});
  await wait('#msg-menu [data-cmd=pin]');
  assert.equal(await el('#msg-menu [data-cmd=mute]').count(),0);
  assert.equal(await el('#msg-menu [data-cmd]').count(),5);
  await page.keyboard.press('Escape');
  await click('.real-chat[data-nex=saved]');
  await page.fill('#saved-thread textarea','личная заметка');
  await click('#saved-thread [type=submit]');
  await wait('.saved-list article');
  assert.equal(await page.evaluate(()=>tables.nex_saved.length),1);
  assert(await el('#private-workspace').isHidden());
  assert(await el('.news-channel').isHidden());
  console.log('30 day picker, previous step, selection, Saved Messages OK',mobile);
  await click('#saved-thread .saved-icon');
  const pick=async selector=>{
   await click(selector);
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),mobile?el('[data-pick=image] input').tap():el('[data-pick=image] input').click()]);
   await picker.setFiles({name:'profile.png',mimeType:'image/png',buffer:fs.readFileSync('icons/icon-192.png')});
   await click('.picker-buttons .form-primary:enabled')
  };
  await pick('.picture-options section:first-child .setting-row');
  await wait('#saved-thread .saved-icon img');
  await pick('.picture-options section:last-child .setting-row');
  await wait('#saved-thread .thread-wall');
  await click('.pulse-dialog .dismiss');
  if(mobile)await click('#saved-thread .back');
  await click('[data-nex=peer]:has-text("Дима")');
  await wait('#private-messages .private-msg');
  assert(await el('#saved-thread').isHidden());
  assert.equal(await el('#peer-avatar img,#private-scroll.thread-wall').count(),0);
  await page.evaluate(()=>{window.online=true;signals.nex_presence_events({})});
  await wait('#peer-avatar.present');
  assert((await el('#peer-username').textContent()).includes('в сети'));
  if(!mobile){
   const name=el('#peer-name'),a=await name.boundingBox();
   await page.mouse.move(a.x+a.width*.75,a.y+7);await page.mouse.down();await page.waitForTimeout(190);
   assert.deepEqual(await name.boundingBox(),a);await page.mouse.up();
   await wait('[data-nex=chat-photo]');await click('#account-content .modal-head button:last-child')
  }
  await page.evaluate(()=>{window.online=false;signals.nex_presence_events({})});
  await page.waitForFunction(()=>!document.querySelector('#peer-avatar.present'));
  if(mobile)await click('#private-workspace .back');
  await click('.mobile-nav [data-action=settings]');
  await click('#settings-panel [data-nex=log]');
  await wait('.nx-directory');await click('.pulse-dialog .dismiss');
  await click('#settings-panel [data-nex=contacts-control]');
  await wait('.nx-fields');await click('.pulse-dialog .dismiss');
  await click('#settings-panel [data-nex=local-pin]');
  await page.fill('input[name=next]','385149');await page.fill('input[name=again]','385149');
  await click('.nx-fields .form-primary');
  await el('.nx-fields').waitFor({state:'detached'});
  await click('#settings-panel [data-nex=local-pin]');
  await click('.nx-fields button[type=button].form-alt');
  await page.fill('#local-lock input','385149');
  await click('#local-lock button');
  await el('#local-lock').waitFor({state:'detached'});
  console.log('Journal, privacy controls, app lock and unlock passed');
  await click('#settings-panel [data-nex=notifications]');
  await wait('[data-nex=test-ring]');
  await click('#account-content .modal-head button:last-child');
  await click('#settings-panel [data-nex=edit-profile]');
  await click('[data-photo-for=avatar]');
  const file=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=c.height=1240;
   const ctx=c.getContext('2d');ctx.fillStyle='navy';ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle='white';ctx.font='90px sans-serif';ctx.fillText('NEX',460,610);
   return c.toDataURL('image/jpeg').split(',')[1]
  });
  await el('[data-pick=image] input').setInputFiles({name:'profile.jpg',mimeType:'image/jpeg',buffer:Buffer.from(file,'base64')});
  await click('.picker-buttons .form-primary:enabled');
  await page.waitForFunction(()=>!!document.querySelector('#nex-profile').fullAvatar);
  await click('#nex-profile [type=submit]');
  await click('.profile-hero .profile-avatar img');
  await page.waitForFunction(()=>document.querySelector('.enlarged img')?.naturalWidth>1000);
  assert(!errors.length,errors.join(', '));
  console.log('Independent icon and wallpaper, online and offline events, stable header OK',mobile)
 }catch(e){console.error((await page.locator('body').innerText()).slice(0,480));throw e}
 finally{await page.close()}
};
