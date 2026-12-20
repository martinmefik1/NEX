// These are device-local preferences, never authentication or messages.
const KEY='nex.preferences.v2';
export function load(){
  const p={theme:'system',muted:false,accent:'violet',customAccent:'#6868d8',wallpaper:'dots',font:15,folders:['groups','channels']};
  try{
    const old=JSON.parse(localStorage.getItem('nex.demo.v1')||'null');
    if(old?.profile?.theme==='dark')p.theme='dark';
    localStorage.removeItem('nex.demo.v1');
    const saved=JSON.parse(localStorage.getItem(KEY)||'null');
    if(saved){
      if(['light','dark','system','midnight','pine','latte','lavender','coal','wine','deepsea','mint','dawn','paper'].includes(saved.theme))p.theme=saved.theme;
      if(['violet','blue','teal','rose','red','gold','green','sky','iris','slate','custom'].includes(saved.accent))p.accent=saved.accent;
      if(/^#[a-f0-9]{6}$/.test(saved.customAccent))p.customAccent=saved.customAccent;
      if(['dots','plain','grid','aurora','ocean','sunset','waves','night','custom'].includes(saved.wallpaper))p.wallpaper=saved.wallpaper;
      if(Number.isInteger(saved.font)&&saved.font>=14&&saved.font<=22)p.font=saved.font;
      p.muted=saved.muted===true;
      if(Array.isArray(saved.folders))p.folders=['groups','channels'].filter(k=>saved.folders.includes(k));
    }
  }catch{}
  return p;
}
export function save(p){try{localStorage.setItem(KEY,JSON.stringify(p));return true}catch{return false}}
