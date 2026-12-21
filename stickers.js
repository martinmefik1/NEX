// NEX originals. Only known, exact message labels render illustrations.
export const packs=['Никс','Персик','Мята','Плюш','Луна','Искра','Снежок','Турбо'];
export const poses=['Привет','Люблю','Ха-ха','Вау','Сплю','Танцую'];
export function stickerLabel(p,i){return 'Стикер · '+packs[p]+' · '+poses[i]}
const catalog=new Map(packs.flatMap((_,p)=>poses.map((_,i)=>[stickerLabel(p,i),[p,i]])));
export function isSticker(body){return catalog.has(body)}
export function stickerArt(p,i,hero=false){
 const [base,dark,light,ink]=[['#9585ff','#5742c8','#d7d0ff','#24234e'],['#ffb367','#de7146','#fff0d6','#552e39'],['#65dcc4','#209c96','#dbfff1','#13464c'],
 ['#cb8557','#763c38','#fff0d6','#552935'],['#e999ce','#964889','#fff1ff','#572447'],
 ['#ff8752','#d14230','#fff3b3','#762c34'],['#48587a','#222d51','#f0f8ff','#172645'],
 ['#61bdf7','#223d81','#c9edff','#192957']][p];
 const heart='<path fill="#ff547f" stroke="#fff" stroke-width="2" d="M0 5C-21-9-6-20 0-11 6-20 21-9 0 5Z"/>';
 const star='<path d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z" fill="#ffcc57"/>';
 const eyes=[0,1].map(n=>{
 const x=n?113:77;
 if(i===1)return '<g transform="translate('+x+' 78) scale(.8)">'+heart+'</g>';
 if(i===2||i===4)return '<path stroke="'+ink+'" fill="none" stroke-width="5" stroke-linecap="round" d="M'+(x-7)+' 76q7 '+(i===2?-12:10)+' 14 0"/>';
 return '<g class="blink-eye"><ellipse cx="'+x+'" cy="75" rx="'+(i===3?9:6)+'" ry="'+(i===3?12:9)+'" fill="'+ink+'"/><circle cx="'+(x-2)+'" cy="71" r="2.4" fill="white"/></g>'
 }).join('');
 const mouth=i===3?'<ellipse cx="95" cy="90" rx="6" ry="7" fill="'+ink+'"/>':i===2?'<path d="M81 86h28q-13 30-28 0" fill="'+ink+'"/><path d="M88 94q7-5 14 0-7 9-14 0" fill="#ff7791"/>':'<path d="M87 87q8 '+(i===4?3:10)+' 16 0" stroke="'+ink+'" stroke-width="3.6" fill="none" stroke-linecap="round"/>';
 const crown=[
 '<g class="antenna"><path d="M95 41V22" stroke="'+dark+'" stroke-width="6"/><circle cx="95" cy="17" r="9" fill="#5be0d5" stroke="#fff" stroke-width="3"/></g><rect x="32" y="61" width="126" height="31" rx="12" fill="'+dark+'"/>',
 '<path d="M43 63Q37 4 75 37M115 37Q153 4 147 63" fill="'+base+'" stroke="'+dark+'" stroke-width="4"/><path d="M50 46l1-15 17 10m54 0 17-10 1 15" fill="#ff846a"/>',
 '<path d="M96 45Q45 13 61 10Q92 6 96 45Q97 7 134 13Q144 32 96 45" fill="#3ba76b" stroke="#186855" stroke-width="3"/>',
 '<g fill="#ce875b" stroke="#763c38" stroke-width="4"><circle cx="55" cy="42" r="20"/><circle cx="135" cy="42" r="20"/></g><path d="M47 46a9 9 0 1 1 13-9m70 0a9 9 0 1 1 13 9" stroke="#ffbfaa" stroke-width="6" fill="none"/>',
 '<g fill="#f3a5db" stroke="#964889" stroke-width="4"><path d="M61 49Q32 6 55 4Q75 1 87 41M104 42Q117 0 134 4Q156 7 129 51"/></g><path d="M56 14L71 40M131 14l-13 25" stroke="#ffe0ef" stroke-width="8" stroke-linecap="round"/>',
 '<path d="M43 69Q20 40 56 24L61 41Q85 31 81 4Q117 12 119 35Q137 30 134 18Q163 40 145 79" fill="#ff8752" stroke="#d14230" stroke-width="4"/><path d="M73 40Q94 29 92 19L107 38" fill="#ffdf4f"/>',
 '<path d="M65 45Q45 13 82 29Q80 13 113 10Q99 26 124 39" fill="#48587a" stroke="#222d51" stroke-width="4"/><g stroke="#2d8ec5" stroke-width="6" fill="#93ddff"><circle cx="39" cy="80" r="13"/><circle cx="151" cy="80" r="13"/></g>',
 '<g fill="#204ba1" stroke="#172852" stroke-width="4"><path d="M44 74L19 39L70 50M146 74L171 39L120 50"/><path d="M67 39L77 20H114L123 39Z"/></g><path d="M86 29H106" stroke="#ffdc5a" stroke-width="7"/>'
 ][p];
 const head=p===0?'<rect x="40" y="32" width="110" height="79" rx="33"/>':p===1?'<path d="M43 62Q44 32 95 32T147 62Q168 116 95 112T43 62Z"/>':'<path d="M39 79Q45 32 95 32T151 79Q160 115 95 113T39 79Z"/>';
 const detail=['','','',
 '<path d="M88 82Q95 79 102 82Q95 92 88 82" fill="#71393e"/>',
 '<path d="M47 80L28 75M46 86L27 90M143 80L162 75M144 86L163 90" stroke="#964889" stroke-width="3" stroke-linecap="round"/>',
 '<path d="M79 40Q95 33 93 23Q108 32 109 40Z" fill="#ffe057"/>',
 '<path d="M84 84Q95 76 106 84L95 92Z" fill="#ffae35"/>',
 '<path d="M45 68Q60 36 94 42T145 68L136 52L97 46L60 51Z" fill="#25488e"/><path d="M81 34H114L110 48H85Z" fill="#fff"/><path d="M90 34H103V48H90Z" fill="#f73f54"/><path d="M42 84L49 74L57 95L97 104L132 95L142 74L149 84L130 105L96 112L63 107Z" fill="#23499c"/>'][p];
 const arm=(right)=>'<g class="paw '+(right?'right':'left')+'"><path d="M'+(right?'120 122Q147 121 150 98':'70 122Q49 123 44 138')+'" stroke="'+dark+'" stroke-width="17" fill="none" stroke-linecap="round"/><g transform="translate('+(right?'150 93':'44 140')+')"><path d="M-12 5Q-19-9-11-8L-7-4Q-9-18-3-15L0-6Q3-20 8-14L7-5Q17-14 14-1Q13 13 2 14Q-7 14-12 5Z" fill="'+light+'" stroke="'+dark+'" stroke-width="3"/></g></g>';
 const extra=[star,'<g transform="scale(1.3)">'+heart+'</g>','<path d="M-8-7l12 6-12 6m14-12 12 6L6 5" stroke="'+dark+'" stroke-width="4" fill="none"/>','<path d="M0-10V3m0 8v1" stroke="#fa764f" stroke-width="6" stroke-linecap="round"/>','<path d="M-9-8H6L-7 7H9" stroke="'+dark+'" fill="none" stroke-width="4"/>','<path d="M0 6V-10l13-3V3" stroke="'+dark+'" stroke-width="4" fill="none"/><ellipse cx="-5" cy="7" rx="7" ry="5" fill="'+dark+'"/><ellipse cx="9" cy="4" rx="7" ry="5" fill="'+dark+'"/>'][i];
 return '<svg class="nex-pal pose-'+i+(hero?' greeting':'')+'" viewBox="0 0 190 190" role="img" aria-label="'+packs[p]+' — '+poses[i]+'"><ellipse class="pal-shadow" cx="95" cy="173" rx="48" ry="6" fill="'+dark+'" opacity=".15"/><g class="pal-body"><g fill="'+dark+'"><rect class="shoe first" x="59" y="146" width="32" height="22" rx="11"/><rect class="shoe second" x="99" y="146" width="32" height="22" rx="11"/></g>'+arm(false)+'<rect x="62" y="95" width="66" height="60" rx="25" fill="'+base+'" stroke="'+dark+'" stroke-width="4"/><path d="M85 137v-17l19 17v-17" stroke="white" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="5"/><g class="pal-head">'+crown+'<g fill="'+base+'" stroke="'+dark+'" stroke-width="4">'+head+'</g><rect x="51" y="47" width="88" height="54" rx="24" fill="'+light+'"/><path d="M63 43q7-5 21-5" fill="none" stroke="#fff" opacity=".65" stroke-width="4" stroke-linecap="round"/><g class="pal-face">'+eyes+detail+mouth+(hero?'<g class="heart-eyes"><g transform="translate(77 78) scale(.8)">'+heart+'</g><g transform="translate(113 78) scale(.8)">'+heart+'</g></g>':'')+'<g fill="#fa7592" opacity=".62"><ellipse cx="65" cy="86" rx="7" ry="3.5"/><ellipse cx="125" cy="86" rx="7" ry="3.5"/></g></g></g>'+arm(true)+'</g><g transform="translate(158 35)"><g class="spark">'+extra+'</g></g><g transform="translate(26 72) scale(.75)"><g class="spark delayed">'+star+'</g></g></svg>'
}
export function renderSticker(body){const pair=catalog.get(body);return pair?stickerArt(...pair):''}
