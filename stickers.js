// NEX originals. Only known, exact message labels render illustrations.
export const packs=['Никс','Персик','Мята'];
export const poses=['Привет','Люблю','Ха-ха','Вау','Сплю','Танцую'];
export function stickerLabel(p,i){return 'Стикер · '+packs[p]+' · '+poses[i]}
const catalog=new Map(packs.flatMap((_,p)=>poses.map((_,i)=>[stickerLabel(p,i),[p,i]])));
export function isSticker(body){return catalog.has(body)}
export function stickerArt(p,i,hero=false){
 const [base,dark,light,ink]=[['#9585ff','#5742c8','#d7d0ff','#24234e'],['#ffb367','#de7146','#fff0d6','#552e39'],['#65dcc4','#209c96','#dbfff1','#13464c']][p];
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
 '<path d="M96 45Q45 13 61 10Q92 6 96 45Q97 7 134 13Q144 32 96 45" fill="#3ba76b" stroke="#186855" stroke-width="3"/>'
 ][p];
 const head=p===0?'<rect x="40" y="32" width="110" height="79" rx="33"/>':p===1?'<path d="M43 62Q44 32 95 32T147 62Q168 116 95 112T43 62Z"/>':'<path d="M39 79Q45 32 95 32T151 79Q160 115 95 113T39 79Z"/>';
 const arm=(right)=>'<g class="paw '+(right?'right':'left')+'"><path d="M'+(right?'120 122Q147 121 150 98':'70 122Q49 123 44 138')+'" stroke="'+dark+'" stroke-width="17" fill="none" stroke-linecap="round"/><g transform="translate('+(right?'150 93':'44 140')+')"><path d="M-12 5Q-19-9-11-8L-7-4Q-9-18-3-15L0-6Q3-20 8-14L7-5Q17-14 14-1Q13 13 2 14Q-7 14-12 5Z" fill="'+light+'" stroke="'+dark+'" stroke-width="3"/></g></g>';
 const extra=[star,'<g transform="scale(1.3)">'+heart+'</g>','<path d="M-8-7l12 6-12 6m14-12 12 6L6 5" stroke="'+dark+'" stroke-width="4" fill="none"/>','<path d="M0-10V3m0 8v1" stroke="#fa764f" stroke-width="6" stroke-linecap="round"/>','<path d="M-9-8H6L-7 7H9" stroke="'+dark+'" fill="none" stroke-width="4"/>','<path d="M0 6V-10l13-3V3" stroke="'+dark+'" stroke-width="4" fill="none"/><ellipse cx="-5" cy="7" rx="7" ry="5" fill="'+dark+'"/><ellipse cx="9" cy="4" rx="7" ry="5" fill="'+dark+'"/>'][i];
 return '<svg class="nex-pal pose-'+i+(hero?' greeting':'')+'" viewBox="0 0 190 190" role="img" aria-label="'+packs[p]+' — '+poses[i]+'"><ellipse class="pal-shadow" cx="95" cy="173" rx="48" ry="6" fill="'+dark+'" opacity=".15"/><g class="pal-body"><g fill="'+dark+'"><rect class="shoe first" x="59" y="146" width="32" height="22" rx="11"/><rect class="shoe second" x="99" y="146" width="32" height="22" rx="11"/></g>'+arm(false)+'<rect x="62" y="95" width="66" height="60" rx="25" fill="'+base+'" stroke="'+dark+'" stroke-width="4"/><path d="M85 137v-17l19 17v-17" stroke="white" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="5"/><g class="pal-head">'+crown+'<g fill="'+base+'" stroke="'+dark+'" stroke-width="4">'+head+'</g><rect x="51" y="47" width="88" height="54" rx="24" fill="'+light+'"/><path d="M63 43q7-5 21-5" fill="none" stroke="#fff" opacity=".65" stroke-width="4" stroke-linecap="round"/><g class="pal-face">'+eyes+mouth+(hero?'<g class="heart-eyes"><g transform="translate(77 78) scale(.8)">'+heart+'</g><g transform="translate(113 78) scale(.8)">'+heart+'</g></g>':'')+'<g fill="#fa7592" opacity=".62"><ellipse cx="65" cy="86" rx="7" ry="3.5"/><ellipse cx="125" cy="86" rx="7" ry="3.5"/></g></g></g>'+arm(true)+'</g><g transform="translate(158 35)"><g class="spark">'+extra+'</g></g><g transform="translate(26 72) scale(.75)"><g class="spark delayed">'+star+'</g></g></svg>'
}
export function renderSticker(body){const pair=catalog.get(body);return pair?stickerArt(...pair):''}
