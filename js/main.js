// Чат Игра · состояние, сохранение, переходы, карта, гардероб и интерфейс.
'use strict'
const VERSION='0.8.1'
const SAVE_KEY='our-city-01'
const DEBUG=/[?&]debug/.test(location.search)
const defaultPeople=[{name:'Старшая',age:4,hair:0,hairColor:0,eyes:0,outfit:0},{name:'Младшая',age:2,hair:1,hairColor:1,eyes:0,outfit:1}]
const GUEST={name:'Гостья',age:3,hair:1,hairColor:5,eyes:2,outfit:3}
if(/[?&]new\b/.test(location.search)){try{localStorage.removeItem(SAVE_KEY)}catch{};history.replaceState(null,'',location.pathname)}
let state=loadState()
function loadState(){
 let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE_KEY))}catch{}
 const st={version:8,coins:0,secret:false,who:0,room:0,wall:0,scene:'town',guest:false,sound:true,scenes:{},people:defaultPeople.map(p=>({...p}))}
 if(saved&&typeof saved==='object'){
  for(const k of ['coins','secret','room','wall','guest','sound','seenVersion'])if(saved[k]!==undefined)st[k]=saved[k]
  st.who=saved.who===1?1:0
  if(Array.isArray(saved.people))st.people=defaultPeople.map((p,i)=>{const s=saved.people[i]||{};const q={...p,...s};if(s.hairColor===undefined)q.hairColor=q.hair===1?1:0;return q})
  if(saved.version>=8){st.scene=SCENES[saved.scene]?saved.scene:'town';st.scenes=saved.scenes||{}}
  else if(saved.people)st.scenes.town={party:saved.people.slice(0,2).map(p=>({x:p.x??500,y:clamp(p.y??470,362,548)}))}
 }
 return st
}
let saveTimer
function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(save,400)}
function save(){
 try{snapshotScene();localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch{}
}
function snapshotScene(){
 if(!G.scene)return
 const sc=state.scenes[G.id]=state.scenes[G.id]||{}
 sc.items=items().filter(i=>i.state==='rest'||i.state==='fall').map(i=>({kind:i.type,x:Math.round(i.x),y:Math.round(i.state==='fall'?i.land.y:i.y),bites:i.bites}))
 sc.party=[0,1].map(i=>{const c=chars().find(c=>c.idx===i);if(!c)return null;const st=c.seat?{kind:c.seat.kind,i:G.scene.seats.indexOf(c.seat)}:null;return {x:Math.round(c.state==='fall'?c.x:c.x),y:Math.round(c.state==='fall'?c.land:c.y),seat:st}})
 state.people.forEach((p,i)=>{const c=chars().find(c=>c.idx===i);p.holding=c&&c.holding?c.holding.type:null})
 state.scene=G.id
}

// ---------- Построение места ----------
function buildScene(id,from){
 const S=SCENES[id]
 G.scene=S;G.id=id;G.ents=[];G.order='';fx.length=0;G.drag=null;G.lightOff=false
 svg.innerHTML=DEFS
 L.bg=el('g',{id:'bg'});L.ents=el('g',{id:'ents'});L.light=el('g',{id:'light','pointer-events':'none'});L.fx=el('g',{id:'fx','pointer-events':'none'});L.debug=el('g',{id:'debug','pointer-events':'none'})
 svg.append(L.bg,L.ents,L.light,L.fx,L.debug)
 L.bg.innerHTML=S.bg()+(S.wall?wallOverlay():'')+sparkles(S)
 G.occ=S.occluders.map((o,i)=>new Occluder(o,i));G.occ.forEach(o=>L.ents.append(o.el))
 const sc=state.scenes[id]||{}
 for(const it0 of (sc.items||S.items)){
  const it={...it0,kind:ITEM_ALIAS[it0.kind]||it0.kind};if(!ITEMS[it.kind])continue
  const surf=S.surfaces.find(s=>Math.abs(s.y-it.y)<2&&it.x>=s.x0-2&&it.x<=s.x1+2)
  const item=addEnt(new Item(it.kind,it.x,it.y,{depth:surf?surf.depth:it.y}))
  if(it.bites){item.bites=it.bites;item.draw()}
 }
 // герои
 const party=[...state.people.map((p,i)=>({p,i}))]
 if(state.guest)party.push({p:GUEST,i:2})
 party.forEach(({p,i},k)=>{
  let pos=S.party[Math.min(k,S.party.length-1)]
  if(k===2)pos={x:S.party[0].x-120,y:S.party[0].y+10}
  const saved=sc.party?.[i]
  if(from==='town'||!from){if(saved&&!from)pos=saved}
  if(id==='town'&&from&&DOOR_SPOT[from]){pos={x:DOOR_SPOT[from].x+(k-1)*70,y:S.floor.y0+30+k*18}}
  const c=new Char(p,{idx:i<2?i:-1});c.x=clamp(pos.x,S.floor.x0,S.floor.x1);c.y=clamp(pos.y,S.floor.y0,S.floor.y1)
  if(i===2)c.resident={stay:false,guest:true}
  addEnt(c)
  if(saved?.seat&&!from){const st=S.seats[saved.seat.i];if(st&&st.kind!=='slide')trySeat(c,st.x+(st.kind==='lie'?90:0),st.y)}
  if(i<2&&p.holding&&(p.holding=ITEM_ALIAS[p.holding]||p.holding)&&ITEMS[p.holding]){const it=addEnt(new Item(p.holding,c.x,c.y));c.give(it,true)}
  if(from&&id!=='town'){c.y-=0;c.hop=0}
 })
 for(const r of S.residents||[]){const c=new Char({...r},{resident:r});c.x=r.x;c.y=r.y;addEnt(c)}
 if(DEBUG)drawDebug(S)
 for(const e of G.ents)e.kind==='char'?updateChar(e,0):updateItem(e,0)
 sortDepth()
 G.active=state.who
 const a=activeChar()
 applyCamera();centerOn(a?a.x:S.w/2,true);applyCamera()
 $('#place').textContent=S.title
 $('#back').hidden=id==='town'
 document.body.dataset.scene=id
 updatePeopleBar()
}
function wallOverlay(){
 const deg=[0,215,93][state.wall%3];if(!deg)return ''
 return `<clipPath id="wallpart"><path d="M0 0H354V320H274V205H0Z M695 0H960V320H945V60H724V320H695Z"/></clipPath><g clip-path="url(#wallpart)" style="filter:hue-rotate(${deg}deg)">${ROOM_IMG(0)}</g>`
}
// мягкие искорки над дверями и интересными местами
function sparkles(S){
 return S.hotspots.filter(h=>h.label).map((h,i)=>`<g class="spark" style="animation-delay:${-i*.7}s" transform="translate(${h.x+h.w*.5} ${h.y+16})"><path d="M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z" fill="#fffbe0"/></g>`).join('')
}
function drawDebug(S){
 let h=''
 h+=`<rect x="${S.floor.x0}" y="${S.floor.y0}" width="${S.floor.x1-S.floor.x0}" height="${S.floor.y1-S.floor.y0}" fill="#0f04" stroke="#0a0"/>`
 for(const s of S.surfaces)h+=`<line x1="${s.x0}" x2="${s.x1}" y1="${s.y}" y2="${s.y}" stroke="#f0f" stroke-width="3"/>`
 for(const s of S.seats)h+=`<circle cx="${s.x+(s.kind==='lie'?90:0)}" cy="${s.y}" r="${s.r}" fill="#00f2" stroke="#00f"/>`
 for(const o of S.occluders)h+=`<polygon points="${o.poly}" fill="#f002" stroke="#f00"/>`
 for(const s of S.hotspots)h+=`<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="none" stroke="#fa0" stroke-dasharray="6 4"/>`
 L.debug.innerHTML=h
}

// ---------- Переходы ----------
let going=false
function go(id){
 if(going||id===G.id)return
 going=true;Sound.door()
 snapshotScene()
 const from=G.id
 const cur=$('#curtain');cur.classList.add('on')
 setTimeout(()=>{
  closePanels()
  buildScene(id,from);save()
  cur.classList.remove('on');going=false
  const hello={home:'Детская: уложи героиню в кровать или включи лампу',cafe:'Кафе: нажми на витрину, перетащи угощение ко рту',neighbor:'В гостях у Ани',town:'Зимний район'}[id]
  toast(hello)
 },520)
}

// ---------- Места-кнопки на сцене ----------
const spawned={}
function spawnFall(kind,x,y,landHint){
 const it=addEnt(new Item(kind,x,y));it.state='fall';it.vy=-260;it.vx=rnd(-60,60);it.vr=rnd(-200,200)
 it.land=landHint||landingFor(x,y);Sound.pop();return it
}
function hotspot(h,p){
 const S=G.scene,a=h.act
 if(a.startsWith('go:')){walkTo(activeChar(),h.x+h.w/2,S.floor.y0+5);setTimeout(()=>go(a.slice(3)),350);return}
 if(a==='tree'){burst('snow',h.x+h.w/2,h.y+40,26);Sound.soft();toast('С ёлки посыпался снег!')
  if(items().filter(i=>i.type.startsWith('gift')).length<4){const x=rnd(h.x+40,h.x+h.w-40);spawnFall(Math.random()<.5?'gift_red':'gift_lilac',x,h.y+160)}return}
 if(a==='secret'){
  if(!state.secret){state.secret=true;state.coins+=25;coinUI();Sound.coin();burst('star',p.x,p.y,12);spawnFall('gift_lilac',p.x,p.y-20);toast('Секрет найден! +25 монет');save()}
  else{burst('star',p.x,p.y,4);toast('Этот секрет уже найден. Может, есть другие?')}
  return}
 if(a==='snowpile'){if(items().filter(i=>i.type==='snowball').length<6){spawnFall('snowball',p.x,p.y)}else toast('Снежков уже много!');return}
 if(a==='wardrobe'){openDress();return}
 if(a==='closet'){if(items().length<12){spawnFall(Math.random()<.5?'cushion':'heart',h.x+h.w/2,h.y+250)}return}
 if(a==='lamp'){G.lightOff=!G.lightOff;Sound.tone(G.lightOff?600:900,G.lightOff?300:1200,.08,'square',.05);drawLight();return}
 if(a==='wall'){state.wall++;L.bg.innerHTML=S.bg()+(S.wall?wallOverlay():'')+sparkles(S);G.occ.forEach(o=>o.el.remove());G.occ=S.occluders.map((o,i)=>new Occluder(o,i));G.order='';save();Sound.pop();toast('Новые обои!');return}
 if(a==='shelf'){if(items().length<12)spawnFall(['house','tree','lantern'][Math.random()*3|0],p.x,h.y+80);else toast('На полке пусто');return}
 if(a==='pastry'){
  if(items().length>=14){toast('На столах уже много угощений');return}
  const kind=FOOD_KINDS[Math.random()*FOOD_KINDS.length|0]
  const surf=S.surfaces[p.x<300?0:1]
  spawnFall(kind,clamp(p.x,surf.x0+20,surf.x1-20),surf.y-40,{y:surf.y,depth:surf.depth})
  const baker=chars().find(c=>c.resident?.id==='liza');if(baker){baker.setExpr('happy',1.2);bubble(baker,'heart')}
  toast(ITEMS[kind].name+'! Перетащи угощение ко рту героини');return}
 if(a==='lantern'){burst('star',h.x+35,h.y+50,8);Sound.coin();return}
}
function drawLight(){
 const S=G.scene
 L.light.innerHTML=G.lightOff?`<rect x="0" y="0" width="${S.w}" height="560" fill="#1b1640" opacity=".55"/><circle cx="318" cy="225" r="150" fill="url(#glow)"/><circle cx="525" cy="230" r="110" fill="#bcd3ff" opacity=".18" filter="url(#soft)"/>`+Array.from({length:14},(_,i)=>`<circle class="twinkle" style="animation-delay:-${i*.37}s" cx="${470+(i*37)%130}" cy="${110+(i*53)%150}" r="1.6" fill="#fff"/>`).join(''):''
}

// ---------- Интерфейс ----------
let toastTimer
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),2600)}
function coinUI(){$('#coins').textContent=state.coins}
function updatePeopleBar(){
 const bar=$('#people');bar.innerHTML=''
 const list=chars().filter(c=>c.idx>=0||c.resident?.guest)
 for(const c of list){
  const b=document.createElement('button');b.className='face'+(c.idx===G.active?' on':'');b.innerHTML=portraitSvg(c.p);b.setAttribute('aria-label',c.p.name)
  b.onclick=()=>{Sound.init();if(c.idx>=0){G.active=c.idx;state.who=c.idx}centerOn(c.x);c.setExpr('wave',1);bubble(c,'hi');updatePeopleBar();saveSoon()}
  bar.append(b)
 }
}
function closePanels(){$('#qa').hidden=true;$('#panel').hidden=true;$('#map').hidden=true;$('#dress').hidden=true;G.paused=false}
function panel(title,html){const p=$('#panel');p.innerHTML=`<div class="phead"><b>${title}</b><button class="x" data-close>✕</button></div>${html}`;p.hidden=false}
$('#panel').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.hasAttribute('data-close')){$('#panel').hidden=true;return}
 const a=b.dataset.a
 if(a==='guest'){
  if(!state.guest){state.guest=true;const S=G.scene,a=activeChar();const c=new Char(GUEST,{idx:-1});c.resident={guest:true};c.x=clamp(G.cam.x+G.cam.w+60,0,S.w);c.y=clamp(a?a.y+10:S.floor.y0+60,S.floor.y0,S.floor.y1);addEnt(c);walkTo(c,clamp((a?a.x:S.w/2)+110,S.floor.x0,S.floor.x1),c.y);setTimeout(()=>{c.setExpr('wave',1.5);bubble(c,'hi')},1500);toast('Гостья уже идёт!')}
  else{state.guest=false;const c=chars().find(c=>c.resident?.guest);if(c){if(c.holding)c.drop();burst('puff',c.x,c.y-60,8);removeEnt(c)}toast('Гостья ушла домой')}
  updatePeopleBar();save();$('#panel').hidden=true
 }
})
document.querySelectorAll('[data-ui]').forEach(b=>b.addEventListener('click',()=>{
 Sound.init();const a=b.dataset.ui
 if(a==='map')openMap()
 if(a==='dress')openDress()
 if(a==='phone')panel('Телефон',`<div class="grid"><button data-a="guest"><span class="big">${state.guest?'👋':'📞'}</span>${state.guest?'Отпустить гостью':'Позвать гостью'}</button></div><p class="hint">Гостью можно таскать, кормить и укладывать спать, как сестёр.</p>`)
 if(a==='back')go('town')
 if(a==='settings')openNews(false)
 if(a==='sound'){state.sound=!state.sound;Sound.on=state.sound;b.classList.toggle('off',!state.sound);save()}
 if(a==='full'){const r=document.documentElement;if(!document.fullscreenElement){(r.requestFullscreen||r.webkitRequestFullscreen)?.call(r)?.then?.(()=>screen.orientation?.lock?.('landscape').catch(()=>{}))}else document.exitFullscreen?.()}
}))
document.querySelectorAll('[data-emote]').forEach(b=>b.addEventListener('click',()=>{
 Sound.init();const c=activeChar();if(!c)return
 const e=b.dataset.emote
 if(e==='wave'){c.setExpr('wave',1.6);bubble(c,'hi');Sound.giggle()}
 if(e==='happy'){c.setExpr('happy',1.6);bubble(c,'heart');c.hopV=480;c.hop=.1;Sound.giggle()}
 if(e==='surprise'){c.setExpr('surprise',1.4);bubble(c,'wow');Sound.pop()}
 if(e==='tired'){c.setExpr('tired',2);bubble(c,'zzz');Sound.snore()}
}))

// ---------- Карта ----------
const MAP_SPOTS=[
 {id:'home',name:'Дом',x:300,y:300,crop:[30,130,330,320],src:'town'},
 {id:'cafe',name:'Кафе',x:620,y:220,crop:[405,120,340,320],src:'town'},
 {id:'town',name:'Ёлка',x:900,y:380,crop:[740,0,330,450],src:'town',cam:665},
 {id:'town',name:'Каток',x:1180,y:250,crop:[1140,330,330,130],src:'town',cam:958},
 {id:'town',name:'Горка',x:1300,y:470,crop:[1500,200,330,260],src:'town',cam:1220},
 {id:'neighbor',name:'Домик соседки',x:1500,y:300,crop:[1840,130,320,320],src:'town'},
]
function openMap(){
 const m=$('#map');m.hidden=false;G.paused=true
 const W=1800,H=760
 const trees=Array.from({length:46},(_,i)=>{const x=(i*397)%W,y=60+(i*211)%(H-120);return MAP_SPOTS.some(s=>Math.hypot(s.x-x,s.y-y)<150)?'':`<g transform="translate(${x} ${y}) scale(${.7+(i%3)*.2})"><path d="M0 -46L22 -8H-22Z" fill="#7fae8b" stroke="#4f7d62" stroke-width="2"/><path d="M0 -60L16 -30H-16Z" fill="#8fbf99" stroke="#4f7d62" stroke-width="2"/><path d="M-12 -34Q0 -40 12 -34" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-4" y="-8" width="8" height="10" fill="#8a5a3c"/></g>`}).join('')
 const road='M120 640C300 560 260 360 300 300S560 260 620 220S820 300 900 380S1100 300 1180 250S1250 420 1300 470S1450 360 1500 300S1700 260 1760 180'
 const spots=MAP_SPOTS.map((s,i)=>{
  const [cx,cy,cw,ch]=s.crop,k=150/Math.max(cw,ch)
  return `<g class="spot" data-i="${i}" transform="translate(${s.x} ${s.y})"><ellipse cy="64" rx="92" ry="20" fill="#9a7bb5" opacity=".25"/>
  <circle r="84" fill="#fff8f3" stroke="#f2c5d6" stroke-width="6"/><circle r="84" fill="none" stroke="#e39bb7" stroke-width="2" stroke-dasharray="5 5"/>
  <clipPath id="mc${i}"><circle r="76"/></clipPath><g clip-path="url(#mc${i})"><svg x="-76" y="-76" width="152" height="152" viewBox="${cx} ${cy} ${cw} ${ch}" preserveAspectRatio="xMidYMid slice"><image href="img/town.png" width="2172" height="724"/></svg></g>
  <g class="pin" transform="translate(0 -96)"><rect x="${-s.name.length*6-16}" y="-20" width="${s.name.length*12+32}" height="34" rx="17" fill="#ff8fb1" stroke="#fff" stroke-width="3"/><text y="4" text-anchor="middle" fill="#fff" font-weight="800" font-size="19">${s.name}</text></g></g>`}).join('')
 const here=MAP_SPOTS.find(s=>s.id===G.id)||MAP_SPOTS[2]
 const me=state.people[state.who]
 m.innerHTML=`<div class="phead maphead"><b>Карта</b><button class="x" data-close>✕</button></div><svg id="mapsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${DEFS}
 <rect width="${W}" height="${H}" fill="#f7eef6"/><g filter="url(#felt)"><path d="M0 0H${W}V${H}H0Z" fill="#fbf3f8"/>
 <path d="M-20 120C240 40 420 180 700 110S1200 40 1500 120S1760 60 1830 90V-20H-20Z" fill="#e2d5f2"/>
 <path d="M980 ${H}C1000 640 860 600 900 520S1080 470 1040 400" fill="none" stroke="#a9d4ea" stroke-width="46" stroke-linecap="round"/>
 <path d="M${W} 620C1600 600 1540 700 1400 ${H}H${W}Z" fill="#cfe6f3"/></g>
 <path d="${road}" fill="none" stroke="#f1dccb" stroke-width="38" stroke-linecap="round"/><path d="${road}" fill="none" stroke="#c99f86" stroke-width="2.5" stroke-dasharray="9 8"/>
 <path d="M980 ${H}C1000 640 860 600 900 520S1080 470 1040 400" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 8"/>
 ${trees}${spots}
 <g class="me" transform="translate(${here.x+70} ${here.y-40})"><circle r="34" fill="#fff" stroke="#ff8fb1" stroke-width="4"/><g transform="scale(.5)">${headBase(me)}${faceSvg(me,'happy')}</g></g>
 </svg><div class="maphint">Листай карту пальцем и нажми на место</div>`
 const ms=$('#mapsvg');let drag=null,ox=0,oy=0
 const vb=()=>ms.viewBox.baseVal
 const fit=()=>{const r=ms.getBoundingClientRect(),w=Math.min(W,H*r.width/r.height);const v=vb();v.width=w;v.height=w*r.height/r.width;v.x=clamp(here.x-w/2,0,W-w);v.y=clamp(here.y-v.height/2,0,H-v.height)};fit()
 ms.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,vx:vb().x,vy:vb().y,moved:false,spot:e.target.closest('.spot')};try{ms.setPointerCapture(e.pointerId)}catch{}}
 ms.onpointermove=e=>{if(!drag)return;const k=vb().width/ms.getBoundingClientRect().width,dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>14)drag.moved=true;if(drag.moved){const v=vb();v.x=clamp(drag.vx-dx*k,0,W-v.width);v.y=clamp(drag.vy-dy*k,0,H-v.height)}}
 ms.onpointercancel=()=>{drag=null}
 ms.onpointerup=e=>{const d=drag;drag=null;if(!d||d.moved)return;const s=d.spot;if(!s)return;const spot=MAP_SPOTS[+s.dataset.i];Sound.pop();closePanels()
  if(spot.id===G.id){if(spot.cam)centerOn(spot.cam);return}
  go(spot.id);if(spot.cam)setTimeout(()=>{const c=activeChar();if(c){c.x=spot.cam;c.y=G.scene.floor.y0+70}centerOn(spot.cam,true)},560)}
 m.querySelector('[data-close]').onclick=closePanels
}

// ---------- Гардероб ----------
const DRESS_TABS=[['outfit','Одежда'],['hair','Причёска'],['hairColor','Цвет волос'],['eyes','Глаза'],['age','Возраст'],['shoes','Обувь'],['brow','Брови'],['lashes','Ресницы'],['lips','Улыбка'],['lids','Веки']]
const DRESS_OPTS={outfit:['Зимняя куртка','Комбинезон','Футболка и джинсы','Сиреневый костюм'],hair:['Косички','Хвостик с бантом'],hairColor:HAIR_NAMES,eyes:['Карие','Голубые','Зелёные'],age:['Малыш','Ползает','Ходит','Средняя','Старшая'],shoes:['Белые','Карамель'],brow:['Мягкие','Дугой'],lashes:['Обычные','Длинные'],lips:['Улыбка','Смех'],lids:['Открытые','Закрытые']}
let dressTab='outfit'
function openDress(){
 const d=$('#dress');d.hidden=false;G.paused=true
 const p=state.people[state.who]
 const prev=`<svg viewBox="-150 -330 300 350">${DEFS}<ellipse cy="4" rx="80" ry="14" fill="url(#shadow)"/><g class="sway" transform="scale(${AGE_SCALE[p.age]*1.05})"><g>${dollSvg(p)}</g></g></svg>`
 const opts=DRESS_OPTS[dressTab].map((n,i)=>{
  let ico=''
  if(dressTab==='hairColor')ico=`<i class="dot" style="background:${HAIR_COLORS[i]}"></i>`
  else if(dressTab==='outfit')ico=`<svg viewBox="-80 -175 160 185">${dollSvg({...p,age:4,outfit:i})}</svg>`
  else if(['hair','eyes','brow','lashes','lips','lids'].includes(dressTab))ico=portraitSvg({...p,[dressTab]:i})
  else if(dressTab==='age')ico=`<b class="big">${['🍼','🧸','👶','🧒','👧'][i]}</b>`
  return `<button data-k="${i}" class="${(p[dressTab]||0)===i?'on':''}">${ico}<span>${n}</span></button>`}).join('')
 const extra=dressTab==='outfit'&&p.outfit<2?`<div class="grid two"><button data-t="hood" class="${p.hood?'on':''}">${p.hood?'Снять капюшон':'Надеть капюшон'}</button><button data-t="unzip" class="${p.unzip?'on':''}">${p.unzip?'Застегнуть':'Расстегнуть'}</button></div>`:''
 d.innerHTML=`<div class="dleft"><div class="who">${state.people.map((q,i)=>`<button data-who="${i}" class="${state.who===i?'on':''}">${portraitSvg(q)}</button>`).join('')}</div>${prev}</div>
 <div class="dright"><div class="phead"><b>Гардероб · ${p.name}</b><button class="x" data-close>Готово</button></div><div class="tabs">${DRESS_TABS.map(([k,v])=>`<button data-tab="${k}" class="${k===dressTab?'on':''}">${v}</button>`).join('')}</div><div class="grid">${opts}</div>${extra}<p class="hint">Все вещи бесплатные. Меняется выбранная героиня.</p></div>`
 d.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;Sound.pop()
  if(b.hasAttribute('data-close')){closePanels();rebuildParty();save();return}
  if(b.dataset.who!==undefined){state.who=+b.dataset.who;G.active=state.who}
  else if(b.dataset.tab)dressTab=b.dataset.tab
  else if(b.dataset.t)p[b.dataset.t]=!p[b.dataset.t]
  else if(b.dataset.k!==undefined)p[dressTab]=+b.dataset.k
  const sc=d.querySelector('.dright').scrollTop;openDress();d.querySelector('.dright').scrollTop=sc;saveSoon()
 }
}
function rebuildParty(){for(const c of chars())if(c.idx>=0){c.p=Object.assign(state.people[c.idx],{});c.build()}updatePeopleBar()}

// ---------- Загрузка ----------
function boot(){
 Sound.on=state.sound!==false;$('[data-ui=sound]').classList.toggle('off',!Sound.on)
 coinUI();$('#ver').textContent=VERSION
 const ld=$('#loader')
 ld.querySelector('.ldoll').innerHTML=`<svg viewBox="-120 -300 240 320">${DEFS}<ellipse cy="4" rx="70" ry="12" fill="url(#shadow)"/><g class="hop"><g transform="scale(1.15)">${dollSvg(state.people[0]).replace('<g class="face"></g>','<g class="face">'+faceSvg(state.people[0],'happy')+'</g>')}</g></g></svg>`
 const imgs=['img/town.png','img/rooms.png','img/felt.png','img/knit.png'];let done=0
 const bar=ld.querySelector('.yarn i'),t0=performance.now()
 const step=()=>{done++;bar.style.width=(done/imgs.length*100)+'%';if(done===imgs.length){const wait=Math.max(0,1300-(performance.now()-t0));setTimeout(start,wait)}}
 imgs.forEach(src=>{const im=new Image();im.onload=im.onerror=step;im.src=src})
 function start(){
  buildScene(state.scene||'town',null)
  ld.classList.add('gone');setTimeout(()=>ld.remove(),700)
  requestAnimationFrame(frame)
  setTimeout(()=>toast('Перетаскивай героинь пальцем, нажимай на дома и вещи'),900)
  window.afterStart?.()
 }
}
window.addEventListener('resize',()=>{if(G.scene)applyCamera()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
window.addEventListener('pagehide',save)
// Офлайн-режим только на настоящем сайте (https), чтобы при проверке на компьютере не мешал старый кеш
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
boot()
