const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const text=fs.readFileSync('apps.js','utf8');
const sandbox={document:{hidden:false},performance};
vm.runInNewContext(text.slice(text.indexOf('export function syncPlayer'),text.indexOf('export async function watchTogether')).replace('export ',''),sandbox);
class Player extends EventTarget{
 paused=true;currentTime=4;readyState=4;duration=30;seeking=false;
 async play(){this.paused=false;this.dispatchEvent(new Event('play'))}
 pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}
}
module.exports=async()=>{
 const v=new Player(),sent=[];let deliver,active=true;
 const playback=sandbox.syncPlayer(v,(action,playing,pos)=>{
  sent.push({action,playing,pos});
  if(action==='get')return new Promise(resolve=>deliver=resolve);
  return Promise.resolve({playing,position_s:pos,stamp:sent.length})
 },()=>active,()=>{});
 // A delayed poll reporting playback must not reverse a local pause and seek.
 const initial=playback.pull();
 await v.play();v.pause();v.currentTime=16;v.dispatchEvent(new Event('seeked'));
 deliver({playing:true,position_s:2,stamp:1});await initial;
 assert.deepEqual(sent,[{action:'get',playing:false,pos:4},{action:'set',playing:false,pos:16}]);
 assert(v.paused&&v.currentTime===16);
 const next=playback.pull();deliver({playing:true,position_s:9,stamp:3});await next;
 v.dispatchEvent(new Event('seeked'));assert(!v.paused&&v.currentTime>=9);assert.equal(sent.length,3);
 const remotePause=playback.pull();deliver({playing:false,position_s:11,stamp:4});await remotePause;
 v.dispatchEvent(new Event('seeked'));assert(v.paused);assert.equal(sent.length,4);
 const pending=playback.pull();active=false;
 deliver({playing:true,position_s:19,stamp:5});await pending;
 assert(v.paused&&v.currentTime===11);playback.stop();await v.play();assert.equal(sent.length,5);
 console.log('Together play, pause, seek, stale poll and leave passed')
};
