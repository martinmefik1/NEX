// Local display preferences only. No account or message data is stored.
const KEY='nex.preferences.v2';
export function load(){let p={theme:'light',muted:false};try{const old=JSON.parse(localStorage.getItem('nex.demo.v1')||'null');if(old?.profile?.theme==='dark')p.theme='dark';localStorage.removeItem('nex.demo.v1');const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){if(['light','dark','system'].includes(saved.theme))p.theme=saved.theme;p.muted=saved.muted===true}}catch{}return p}
export function save(p){try{localStorage.setItem(KEY,JSON.stringify(p));return true}catch{return false}}
