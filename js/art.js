// Чат Игра · рисование кукол и общих SVG-деталей.
// Куклы собираются из фрагментов атласов img/felt.webp и img/knit.webp (сетка 1254×1254).
// Локальные координаты куклы отсчитываются от ступней (0,0), вверх — минус.
'use strict'
const NS='http://www.w3.org/2000/svg'
const HAIR_COLORS=['#844433','#f8bc58','#bd8758','#494050','#fff4e5','#fa80ac','#bf83ec','#76bafb','#ed692c']
const HAIR_NAMES=['Каштановые','Светлые','Русые','Чёрные','Белые','Розовые','Сиреневые','Голубые','Рыжие']
const AGE_SCALE=[.88,.9,.95,1.12,1.27]
// Граница корпуса и ног в атласе (низ куртки и верх штанов остаются на корпусе)
const HIP=[986,1000,1008,1000]
// Шарниры в локальных координатах: плечо внутри группы руки, бедро внутри группы ноги
const SHOULDER=[18,-95]
const hipPivot=o=>[20.7,(HIP[o]-1246)*.19+3]
const ink='#291928'
const pair=fn=>[-1,1].map(d=>`<g transform="scale(${d} 1)">${fn(d)}</g>`).join('')
const path=(d,c='none',s='none',w=1)=>`<path d="${d}" fill="${c.startsWith('@')?'url(#'+c.slice(1)+')':c}" stroke="${s}" stroke-width="${w}"/>`
const lineArt=(d,c,w=1.85)=>path(d,c,ink,w)
function tint(c,n){return '#'+c.slice(1).match(/../g).map(x=>Math.round(n<0?parseInt(x,16)*(1+n):255*n+parseInt(x,16)*(1-n)).toString(16).padStart(2,'0')).join('')}
function gradient(id,list,rad=false,vertical=false){
 const t=rad?'radialGradient':'linearGradient'
 return `<${t} id="${id}" ${rad?'cx=".44" cy=".36" r=".63"':vertical?'x2="0" y2="1"':''}>${list.map((c,i)=>`<stop offset="${i/(list.length-1)}" stop-color="${c}"/>`).join('')}</${t}>`
}
const paints={pink:['#b35172','#f694ac','#ffd1ce','#ff9bb2','#b95675'],milk:['#b699b4','#ffe9db','#fffef9','#fff5ee','#d7b9c0'],gold:['#ed932b','#fff6a6','#ffbe49'],cocoa:['#5b2c22','#8a4a35','#6b3628'],mint:['#5fa79a','#a9e3d4','#7cc3b4'],berry:['#b8334b','#f06a7d','#c93d55'],ginger:['#9a5525','#d8904e','#b56a32'],snow:['#c9d6ec','#ffffff','#e6eef9']}
const DEFS='<defs>'+Object.entries(paints).map(([k,v])=>gradient(k,v)).join('')+
 gradient('blush',['#ff6b6da8','#ff877000'],true)+gradient('shadow',['#52346f88','#58479600'],true)+
 gradient('glow',['#fff3b0cc','#ffd27a00'],true)+
 // Войлочная фактура: мягкие волокна поверх нарисованных предметов
 `<filter id="felt" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/>
 <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 -.18" result="fib"/>
 <feComposite in="fib" in2="SourceAlpha" operator="in" result="fib2"/>
 <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="d"/>
 <feMerge><feMergeNode in="d"/><feMergeNode in="fib2"/></feMerge></filter>`+
 `<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>`+
 '</defs>'

function piece(x,y,w,h,X,Y,k=.19,file='felt'){
 return `<svg pointer-events="none" overflow="hidden" x="${X}" y="${Y}" width="${w*k}" height="${h*k}" viewBox="${x} ${y} ${w} ${h}"><image href="img/${file}.webp" width="1254" height="1254"/></svg>`
}

let uidCounter=0
// Голова без мимики: волосы и лицо из атласа + перекраска волос.
function headBase(p){
 const uid='locks'+(++uidCounter)
 const b=p.hair===1,n=p.hairColor??0
 const crop=b?[636,0,618,492,-41,-55]:[0,0,622,600,-63,-50]
 const img=piece(...crop)
 let out=img
 if(n!==Number(b)){
  // Перекраска только по маске волос (tools/make_hairmask.py): лицо, бант и резинки не трогаем,
  // чёлка красится целиком. Яркость пряжи сохраняется, чтобы была видна вязка.
  const m=b?.674:.324,c=HAIR_COLORS[n].match(/\w\w/g).map(h=>parseInt(h,16)/255)
  const lum=(c[0]*.3+c[1]*.59+c[2]*.11),k=lum>.8?.75:lum<.3?.7:1
  const ch=['R','G','B'].map((L,i)=>`<feFunc${L} type="linear" slope="${k}" intercept="${(c[i]-m*k).toFixed(3)}"/>`).join('')
  out+=`<filter id="${uid}f" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/><feComponentTransfer>${ch}</feComponentTransfer></filter>`+
   `<mask id="${uid}m" maskUnits="userSpaceOnUse" x="-300" y="-300" width="600" height="600">${piece(crop[0],crop[1],crop[2],crop[3],crop[4],crop[5],.19,'hairmask')}</mask>`+
   `<g mask="url(#${uid}m)" filter="url(#${uid}f)">${img}</g>`
 }
 if(!p.short)return out
 // короткая стрижка (папа): прячем косички, лицо остаётся
 const sid='short'+uidCounter
 return `<clipPath id="${sid}"><path d="M-63 -50H55V6H-63Z"/><ellipse cx="-4" cy="14" rx="34" ry="31"/></clipPath><g clip-path="url(#${sid})">${out}</g>`
}
// Мимика поверх лица. f: '', blink, sleep, happy, lift, surprise, eat, tired, wave, sad
function faceSvg(p,f){
 const b=p.hair===1
 const closed=['sleep','tired','happy','blink','eat'].includes(f)||p.lids
 const eyes=(b?[[-15,3],[14,5]]:[[-13,6],[19,3]]).map(([x,y])=>`<g transform="translate(${x} ${y})">
 ${closed?piece(b?844:330,b?278:268,46,41,-4.6,-4,.2)+path(f==='happy'||f==='eat'?'M-4 1Q0 -5 4 1':'M-4 0Q0 5 4 0','none','#632e22',1.5):p.eyes?'<circle r="2.7" fill="'+(p.eyes===1?'#346985':'#456b49')+'"/><circle r=".9" cx="-.6" cy="-1" fill="white"/>':''}
 ${f==='surprise'||f==='lift'?'<circle r="1" cx=".8" cy="-1.2" fill="white"/>':''}
 ${p.brow||f==='sad'?path(f==='sad'?'M-4 -7q4 -3 8 -1':'M-4 -8q4 -4 8 0','none','#8a4831',1.4):''}
 ${p.lashes?path('M-2 -2l-2 -2M2 -2l2 -2','none','#502317',1.1):''}</g>`).join('')
 const mx=b?-1:4,my=b?13:14
 let mouth=''
 if(['lift','surprise'].includes(f))mouth='<ellipse rx="5" ry="3.4" fill="#f4c9a9"/><ellipse cy="1" rx="3.6" ry="4.4" fill="#933e2e"/><ellipse cy="3" rx="2.2" ry="1.4" fill="#ef867f"/>'
 else if(f==='eat')mouth='<ellipse rx="5" ry="3.4" fill="#f4c9a9"/><ellipse cy="1" rx="4.5" ry="2.6" fill="#933e2e"/>'
 else if(f==='sad')mouth='<ellipse rx="6" ry="3.6" fill="#f4c9a9"/>'+path('M-4 2Q0 -2 4 2','none','#8d3527',1.4)
 else if(p.lips||['happy','wave'].includes(f))mouth=path('M-6 -1Q0 3 6 -1Q0 10 -6 -1','#8d3527')+path('M-3 3Q0 1 3 3Q0 6 -3 3','#ef867f')
 return `${eyes}<g transform="translate(${mx} ${my})">${mouth}</g>`
}
// Полная кукла. Возвращает разметку с именованными частями для покадровой анимации.
function dollSvg(p){
 const winter=p.outfit<2,suit=p.outfit===1,coat=['#ff9eb1','#c098ed','#fffaf1','#ffd3d4'][p.outfit]
 const crawl=p.age===1,baby=p.age===0,short=p.age===2
 const neck=baby?-65:crawl?-54:short?-95:-117
 const o=p.outfit,b=o%2,file=o<2?'felt':'knit',mid=[411,853,395,852][o],k=.19
 const crop=(x,y,w,h)=>piece(x,y,w,h,(x-mid)*k,(y-1246)*k,k,file)
 const leg=d=>{
  const x=d>0?mid:mid-218,boot=[1080,1090,1120,1110][o],top=HIP[o]
  return `<g transform="rotate(${crawl?-65:0} 12 -49)"><g class="leg" data-side="${d}"><g transform="scale(${d} 1)">${crop(x,top,218,boot-top+1)}<g style="filter:${p.shoes?'sepia(.8) brightness(.55)':'none'}">${crop(x,boot,218,1254-boot)}</g></g></g></g>`
 }
 const arm=d=>`<g transform="translate(12 -10)"><g class="arm" data-side="${d}"><g transform="rotate(-10 16 -91) scale(${b?1:-1} 1)">${piece(b?1069:22,678,156,393,b?3:-33,-101,.185,file)}</g>${d===1?'<g class="hand" transform="translate(18 -34)"></g>':'<g class="hand2" transform="translate(18 -34)"></g>'}</g></g>`
 const torso=crop([161,645,178,634][o],600,[461,414,438,432][o],HIP[o]-600+6)+(winter&&p.unzip?path('M-8 -107L0 -55L9 -107Z','#fff2dc','#99604e',1):'')
 const hood=winter&&p.hood?'<ellipse cy="-14" rx="54" ry="53" fill="'+coat+'" stroke="'+ink+'" stroke-width="3"/>'+Array.from({length:27},(_,j)=>`<ellipse transform="translate(0 -14) rotate(${j*360/27})" cy="-49" rx="11" ry="12" fill="#fff8ed"/>`).join(''):''
 const bodyPart=baby?`<g class="legs"></g>`+lineArt('M-32 -64Q0 -88 32 -64Q37 -2 0 0Q-39 -4 -32 -64','#ffa3be')+path('M-30 -52L26 -26M30 -52L-26 -27','none','white',5):
  `<g transform="scale(1 ${short?.81:1}) translate(0 ${crawl?47:0})"><g class="legs">${pair(leg)}</g><g class="torso">${torso}</g>${pair(arm)}</g>`
 return `<g class="pose"><rect class="hit" x="-55" y="${neck-91}" width="110" height="${91-neck}" fill="transparent"/>${bodyPart}
 <g class="head" data-neck="${neck-(baby?22:short?16:21)}" transform="translate(0 ${neck-(baby?22:short?16:21)})"><g class="headin"><g transform="scale(${short?1.04:1})">${hood}<g pointer-events="none">${headBase(p)}<g class="face"></g></g></g></g></g></g>`
}
// Маленький портрет для кнопок.
function portraitSvg(p,f=''){
 return `<svg viewBox="-62 -70 124 124"><g pointer-events="none">${headBase(p)}${faceSvg(p,f)}</g></svg>`
}
function el(tag,attrs={},html){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html!==undefined)e.innerHTML=html;return e}
