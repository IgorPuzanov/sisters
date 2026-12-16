// Sisters · семейная жизнь: режимы, часы, потребности, плач и подсказки, самостоятельность,
// родители, прятки под ёлкой. Все числа — в LIFE_CFG (предложение для баланса, не утверждено).
// Время и потребности идут только пока игра открыта и в «Живом мире». Штрафов нет.
'use strict'
const LIFE_CFG={
 // Календарь (предложение Q01): 30 минут игры = 1 день, 4 дня = месяц, 12 месяцев = 48 дней в году
 calendar:{dayMinutes:30,daysPerMonth:4,monthsPerYear:12},
 // Взросление не включено, пока не согласовано (Q02)
 growth:{enabled:false},
 // Потребности: сколько убывает за минуту живого мира (из 100)
 needs:{
  food:{name:'Сытость',icon:'🍼',perMin:3.2},
  sleep:{name:'Энергия',icon:'🛏️',perMin:2.2},
  fun:{name:'Игрушки',icon:'🧸',perMin:2.8},
  hug:{name:'Обнимашки',icon:'🤗',perMin:2.6},
  diaper:{name:'Подгузник',icon:'🧷',perMin:2.4,maxAge:2},
 },
 // Чем выше в списке, тем раньше её замечают, если низких потребностей несколько (приоритет ухода)
 carePriority:['diaper','food','sleep','hug','fun'],
 cry:{below:25,cooldownSec:150,maxSec:90,firstAfterSec:40},
 older:{selfCare:true,low:30},
 restore:{eat:45,sleepPerSec:6,toy:40,hugAfterSec:1.5,hug:60,diaper:100,parentsTo:90},
 autonomy:{everySec:[5,10]},
 hide:{everySec:420,firstAfterSec:150,coins:15},
}
const NEED_KEYS=Object.keys(LIFE_CFG.needs)
const PARENTS={
 mom:{name:'Мама',age:4,hair:1,hairColor:2,eyes:1,outfit:3,scale:1.18,lips:1},
 dad:{name:'Папа',age:4,hair:0,hairColor:3,eyes:0,outfit:2,scale:1.26,short:true,brow:1},
}

// ---------- Состояние ----------
function lifeState(){
 const L0={mode:null,min:0,younger:'here',parents:{mom:false,dad:false},rewards:{},needs:[fullNeeds(),fullNeeds()]}
 const s=state.life=Object.assign(L0,state.life||{})
 s.needs=[0,1].map(i=>Object.assign(fullNeeds(),(s.needs||[])[i]||{}))
 s.parents=Object.assign({mom:false,dad:false},s.parents)
 return s
}
function fullNeeds(){const n={};NEED_KEYS.forEach(k=>n[k]=100);return n}
const life=lifeState()
const T={acc:0,cryNext:LIFE_CFG.cry.firstAfterSec,hideNext:LIFE_CFG.hide.firstAfterSec,crying:null,hidden:null,handoff:null}
const live=()=>life.mode==='live'
const hasNeed=(i,k)=>{const n=LIFE_CFG.needs[k];if(!n.maxAge)return true;return (state.people[i].age??4)<=n.maxAge&&i===1}

// ---------- Часы ----------
function clockText(){
 const c=LIFE_CFG.calendar,dayLen=c.dayMinutes,day=Math.floor(life.min/dayLen)
 const part=(life.min%dayLen)/dayLen
 const tod=part<.25?'Утро':part<.55?'День':part<.8?'Вечер':'Ночь'
 const month=Math.floor(day/c.daysPerMonth)%c.monthsPerYear+1,year=Math.floor(day/(c.daysPerMonth*c.monthsPerYear))+1
 return `${tod} · день ${day%c.daysPerMonth+1}, месяц ${month}, год ${year}`
}
function drawClock(){const e=$('#clock');if(!e)return;e.hidden=!live();e.textContent=['🌅','☀️','🌇','🌙'][Math.min(3,Math.floor((life.min%LIFE_CFG.calendar.dayMinutes)/LIFE_CFG.calendar.dayMinutes*4.0+0))]+' '+clockText().split(' · ')[0];e.title=clockText()}

// ---------- Выбор режима при запуске ----------
function chooseMode(then){
 const box=$('#qa');box.hidden=false;G.paused=true
 const cur=life.mode||'live'
 box.innerHTML=`<div class="qacard mode"><div class="phead"><b>Как играем сегодня?</b></div>
 <div class="grid two modes"><button data-mode="free" class="${cur==='free'?'on':''}"><span class="big">🎈</span><b>Свободная игра</b><small>Без забот: сестрёнки не хотят есть и не плачут. Просто играйте.</small></button>
 <button data-mode="live" class="${cur==='live'?'on':''}"><span class="big">🏡</span><b>Живой мир</b><small>Сестрёнки живут сами: проголодаются, устанут, младшая может заплакать или спрятаться.</small></button></div>
 <p class="hint">Режим можно сменить в шестерёнке, прогресс не теряется. Пока игра закрыта, время стоит.</p></div>`
 box.onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;box.onclick=null;setMode(b.dataset.mode,true);box.hidden=true;G.paused=false;then&&then()}
}
function setMode(m,quiet){
 life.mode=m;if(m==='free')stopCry(true);drawClock();save()
 if(!quiet)toast(m==='live'?'Живой мир: сестрёнки живут сами':'Свободная игра: без забот')
}

// ---------- Плач и подсказки ----------
function younger(){return chars().find(c=>c.idx===1)}
function lowestNeed(i){
 const n=life.needs[i];let best=null
 for(const k of LIFE_CFG.carePriority){if(!hasNeed(i,k))continue;if(n[k]<LIFE_CFG.cry.below&&(!best||n[k]<n[best]-10))best=k}
 return best
}
function startCry(c,cause){T.crying={c,cause,t:0,hug:0};c.setExpr('sad',2);Sound.tone(520,380,.6,'triangle',.05);toast(`${c.p.name} плачет. Коснитесь её, чтобы понять почему`)}
function stopCry(silent){
 const k=T.crying;if(!k)return
 T.crying=null;T.cryNext=LIFE_CFG.cry.cooldownSec
 if(!silent&&k.c.el.isConnected){k.c.setExpr('happy',1.6);bubble(k.c,'heart');burst('heart',k.c.x,k.c.y-k.c.height,4);Sound.giggle()}
}
function lifeTap(c){
 if(c.resident?.id==='liza'){openOrder();return true}
 if(T.game?.kind==='tag'&&c.idx===1){const g=T.game;g.left--;Sound.giggle();burst('star',c.x,c.y-c.height,5);c.setExpr('happy',1.2)
  if(g.left<=0){T.game=null;c.speedK=1;c.target=null;c.state='stand';satisfy(1,'fun',45);const o=chars().find(o=>o.idx===0);if(o){o.plan={go:'hug',to:c};walkTo(o,c.x-55,c.y)}toast('Поймали! Младшая хохочет');return true}
  toast('Поймали! Ещё '+g.left);runAway(c);return true}
 if(T.crying&&T.crying.c===c){
  const n=LIFE_CFG.needs[T.crying.cause]
  bubble(c,`<text font-size="18" text-anchor="middle" y="6">${n.icon}</text>`)
  toast({food:'Хочет кушать — поднесите еду ко рту',sleep:'Устала — уложите в кровать в детской',fun:'Скучно — дайте ей игрушку или вещь в руку',hug:'Хочет на ручки — возьмите и подержите',diaper:'Мокрый подгузник — уложите на кровать в детской и нажмите «Переодеть»'}[T.crying.cause])
  return true
 }
 return false
}
function satisfy(i,k,v){const n=life.needs[i];n[k]=Math.min(100,v>=100?100:n[k]+v)
 if(T.crying&&T.crying.c.idx===i&&n[T.crying.cause]>=LIFE_CFG.cry.below+20)stopCry()}
// Хуки движка
function lifeAte(c){if(c.idx>=0)satisfy(c.idx,'food',LIFE_CFG.restore.eat)}
function lifeGot(c,it){
 if(it.type==='diaper'){if(c.idx===1&&hasNeed(1,'diaper'))changeDiaper(c,it);return}
 if(c.idx>=0&&!ITEMS[it.type].food)satisfy(c.idx,'fun',LIFE_CFG.restore.toy)}

// ---------- Кнопки заботы (видны всегда, внизу по центру) ----------
// Действуют на ту, кто плачет, а если никто не плачет — на выбранную сестру.
function careTarget(){return (T.crying&&T.crying.c.el.isConnected&&T.crying.c)||activeChar()}
function careButtons(){
 const bar=$('#care');if(!bar)return
 const c=careTarget();let html=''
 if(T.hidden)html=`<button data-care="giveup"><b>🏳️</b><span>Сдаюсь</span></button>`
 else if(c&&!G.paused){
  const small=c.idx===1&&hasNeed(1,'diaper')
  html=`<i class="who">${portraitSvg(c.p,T.crying?.c===c?'sad':'')}</i>`+
   `<button data-care="feed"><b>🍽️</b><span>Покормить</span></button>`+
   `<button data-care="sleep"><b>🛏️</b><span>Спать</span></button>`+
   (small?`<button data-care="diaper"><b>🧷</b><span>Переодеть</span></button>`:'')+
   `<button data-care="hug"><b>🤗</b><span>Обнять</span></button>`+
   (younger()?`<button data-care="play"><b>🎲</b><span>Играть</span></button>`:'')
 }
 if(bar.dataset.k!==html){bar.dataset.k=html;bar.innerHTML=html;bar.hidden=!html}
}
function careFeed(c){
 if(c.eating){toast(c.p.name+' уже кушает');return}
 const f=items().filter(it=>it.state==='rest'&&ITEMS[it.type].food).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0]
 let it=f
 if(it){burst('puff',it.x,it.y-20,4)}
 else{
  const kind=c.idx===1?'bottle':FOOD_KINDS[Math.random()*FOOD_KINDS.length|0]
  it=addEnt(new Item(kind,c.x,c.y-c.height));burst('star',c.x,c.y-c.height,5)
 }
 if(c.state==='lie'||c.state==='held')standUp(c)
 feed(c,it);toast(`${c.p.name} кушает: ${ITEMS[it.type].name.toLowerCase()}`)
}
function careSleep(c){
 const bed=G.scene.seats.find(s=>s.kind==='lie')
 if(!bed){toast('Кровать — в детской. Идём домой!');const idx=c.idx;go('home');setTimeout(()=>{const k=chars().find(o=>o.idx===idx);if(k)careSleep(k)},900);return}
 if(c.state==='lie'){toast(c.p.name+' уже спит');return}
 const other=chars().find(o=>o!==c&&o.seat===bed);if(other)standUp(other)
 c.plan={go:'bed',st:bed};walkTo(c,bed.x+140,G.scene.floor.y0+30);toast(c.p.name+' идёт спать')
}
function careDiaper(c){
 // свежий подгузник появляется над младшей и опускается к ней в руки (его можно и перетащить самому)
 const it=addEnt(new Item('diaper',c.x,c.y-c.height-30));burst('star',c.x,c.y-c.height-40,5)
 if(c.state==='lie'){it.x=c.x+40;it.y=c.y-40;changeDiaper(c,it);return}
 setTimeout(()=>{if(it.el.isConnected&&c.el.isConnected&&!it.owner)c.give(it)},350)
}
function changeDiaper(c,it){
 satisfy(1,'diaper',100)
 setTimeout(()=>{
  const x=c.state==='lie'?c.x+40:c.x,y=c.state==='lie'?c.y-20:c.y-c.height*.4
  if(it.el.isConnected)removeEnt(it)
  burst('puff',x,y,10);burst('star',x,y-20,4);Sound.pop();Sound.giggle()
  if(c.state!=='lie'){c.setExpr('happy',1.6);c.hopV=420;c.hop=.1}
  toast('Чистый подгузник! Младшей снова хорошо');careButtons()
 },700)
}
function careHug(c){
 const o=chars().find(o=>o.idx>=0&&o!==c&&!o.hidden)||chars().find(o=>o.resident?.parent)
 if(c.state==='held'){satisfy(c.idx,'hug',LIFE_CFG.restore.hug);burst('heart',c.x,c.y-c.height,5);return}
 if(!o){c.setExpr('happy',1.5);burst('heart',c.x,c.y-c.height,5);satisfy(c.idx,'hug',30);return}
 if(o.state==='lie'||o.state==='sit')standUp(o)
 o.plan={go:'hug',to:c};walkTo(o,c.x+(o.x<c.x?-55:55),c.y);toast(o.p.name+' идёт обниматься')
}
function careAction(a){
 const c=careTarget();Sound.init()
 if(a==='giveup'){giveUpHide();return}
 if(!c)return
 if(a==='feed')careFeed(c)
 if(a==='sleep')careSleep(c)
 if(a==='diaper')careDiaper(c)
 if(a==='hug')careHug(c)
 if(a==='play')panel('Во что поиграем?',`<div class="grid">
  <button data-a="g:hide"><span class="big">🙈</span>Прятки</button>
  <button data-a="g:tag"><span class="big">🏃‍♀️</span>Догонялки</button>
  <button data-a="g:tickle"><span class="big">🤭</span>Щекотка</button>
  <button data-a="g:toss"><span class="big">🎈</span>Подбросить</button>
  ${G.id==='town'?'<button data-a="g:snow"><span class="big">❄️</span>Снежки</button>':''}
  <button data-a="g:dance"><span class="big">🎵</span>Танцы</button></div>
  <p class="hint">Младшую можно и просто взять на руки: подержите — она обнимет вас.</p>`)
 careButtons()
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-care]');if(b)careAction(b.dataset.care)})

// ---------- Игры с младшей ----------
function playGame(g){
 const y=younger(),o=chars().find(c=>c.idx===0);if(!y){toast('Младшая у родителей — позовите её в телефоне');return}
 if(y.state!=='stand'&&y.state!=='walk'){standUp(y)}
 if(g==='hide'){if(!startHide())toast('Сейчас младшая занята — попробуйте чуть позже');return}
 if(g==='tag'){T.game={kind:'tag',left:3,until:G.t+45};y.speedK=1.7;runAway(y);toast('Догонялки! Нажимайте на младшую, чтобы поймать её — 3 раза');return}
 if(g==='tickle'){if(o&&o!==y){o.plan={go:'tickle',to:y};walkTo(o,y.x-55,y.y);toast('Старшая идёт щекотать!')}else tickle(y);return}
 if(g==='toss'){y.hopV=1100;y.hop=.1;y.setExpr('happy',2);Sound.whee();burst('star',y.x,y.y-y.height,6);setTimeout(()=>{Sound.giggle();bubble(y,'heart')},700);satisfy(1,'fun',15);return}
 if(g==='snow'){const t=o||y,tg=t===o?y:o;if(!tg){toast('Нужны обе сестры');return}
  const f=G.scene.floor,throwIt=()=>{if(!t.el.isConnected||!tg.el.isConnected)return
   const dx=tg.x-t.x,sgn=dx<0?-1:1,it=addEnt(new Item('snowball',t.x+sgn*20,t.y-t.height*.7))
   it.from=t;it.state='fall';it.vy=-380;it.vx=sgn*clamp(Math.abs(dx)/.42,180,900);it.vr=300;it.land=landingFor(tg.x,tg.y)
   t.facing=sgn;t.setExpr('happy',1);Sound.whee()}
  if(Math.abs(tg.x-t.x)<160){const nx=clamp(t.x+(t.x<f.x1-300?260:-260),f.x0+40,f.x1-40);walkTo(tg,nx,t.y);toast('Снежки! Младшая убегает подальше…');setTimeout(throwIt,1600)}else throwIt();return}
 if(g==='dance'){T.game={kind:'dance',until:G.t+6};for(const c of chars())if(c.idx>=0||c.resident?.parent){c.setExpr('happy',6)}Sound.giggle();toast('Танцуем!');return}
}
function runAway(y){const f=G.scene.floor,a=activeChar();let x=rnd(f.x0+60,f.x1-60);if(a&&Math.abs(x-a.x)<200)x=clamp(a.x+(Math.random()<.5?-1:1)*rnd(260,420),f.x0+60,f.x1-60);walkTo(y,x,rnd(f.y0+20,f.y1-10))}
function tickle(y){y.setExpr('happy',2.5);for(let k=0;k<4;k++)setTimeout(()=>{if(y.el.isConnected){y.hopV=380;y.hop=.1;Sound.giggle()}},k*350);burst('heart',y.x,y.y-y.height,6);satisfy(1,'fun',30);satisfy(1,'hug',20);bubble(y,'heart')}
function lifeHit(c,it){
 const h=headPoint(c);burst('snow',h.x,h.y+60,10);burst('puff',h.x,h.y+20,4);Sound.soft();c.setExpr('surprise',.7);bubble(c,'wow')
 it.vx*=-.25;setTimeout(()=>{if(c.el.isConnected){c.setExpr('happy',1.5);Sound.giggle();c.hopV=400;c.hop=.1}},700)
 if(c.idx>=0)satisfy(c.idx,'fun',12)
}

// ---------- Кафе: заказ у Лизы ----------
const MENU=[['coffee','☕','Кофе с пенкой'],['cocoa','🍫','Какао'],['cupcake','🧁','Кекс с вишней'],['cupcake_white','🧁','Кекс'],['cake','🎂','Торт'],['tart','🍓','Корзиночка'],['roll','🍥','Рулет']]
function openOrder(){
 panel('Лиза: что приготовить?',`<div class="grid">${MENU.map(([k,e,n])=>`<button data-a="order:${k}"><span class="big">${e}</span>${n}</button>`).join('')}</div><p class="hint">Готовое Лиза поставит на стойку. Перенесите угощение ко рту, на столик к стулу или нажмите «Покормить».</p>`)
}
function order(kind){
 const liza=chars().find(c=>c.resident?.id==='liza');if(!liza)return
 if(items().length>=16){toast('На столах уже много угощений');return}
 liza.setExpr('happy',1.5);bubble(liza,'note');Sound.tone(660,880,.1,'triangle',.06)
 toast('Лиза готовит: '+MENU.find(m=>m[0]===kind)[2].toLowerCase()+'…')
 setTimeout(()=>{if(!liza.el.isConnected)return;const st=G.scene.surfaces.find(s=>s.name==='стойка');const x=rnd(st.x0+20,st.x1-20);spawnFall(kind,x,st.y-50,{y:st.y,depth:st.depth});bubble(liza,'heart');Sound.coin();toast('Готово! Угощение на стойке')},1300)
}

// ---------- Самостоятельность ----------
function think(c){
 // Неуправляемая героиня выбирает дело сама. Любое касание игрока перехватывает управление.
 if(c.state!=='stand'||c.hidden||c.idx===G.active||G.drag?.ent===c)return
 const i=c.idx,n=life.needs[i],S=G.scene
 if(live()){
  if(n.food<LIFE_CFG.older.low+(i?10:0)){const f=items().filter(it=>it.state==='rest'&&ITEMS[it.type].food).sort((a,b)=>Math.abs(a.x-c.x)-Math.abs(b.x-c.x))[0]
   if(f){c.plan={go:'eat',it:f};walkTo(c,f.x,clamp(f.y+20,S.floor.y0,S.floor.y1));return}}
  if(n.sleep<LIFE_CFG.older.low&&i===0){const bed=S.seats.find(s=>s.kind==='lie'&&!seatTaken(s,c));if(bed){c.plan={go:'bed',st:bed};walkTo(c,bed.x+140,S.floor.y0+20);return}
   c.setExpr('tired',2);bubble(c,'zzz');return}
  if(i===1&&n.hug<45){const sis=chars().find(o=>o.idx===0);if(sis&&!sis.hidden&&sis.state==='stand'){c.plan={go:'hug',to:sis};walkTo(c,sis.x+50,sis.y);return}}
  if(i===0&&n.hug<40){const y=younger();if(y&&y.state==='stand'){c.plan={go:'hug',to:y};walkTo(c,y.x-50,y.y);return}}
 }
 // обычная жизнь: побродить, иногда помахать или принести сестре вещь
 const r=Math.random(),f=S.floor
 if(r<.18){c.setExpr('wave',1.3);bubble(c,Math.random()<.5?'note':'heart')}
 else if(r<.32&&i===1&&!c.holding){const it=items().filter(it=>it.state==='rest'&&!ITEMS[it.type].food&&!ITEMS[it.type].care&&it.y>f.y0-10)[0];if(it){c.plan={go:'gift',it};walkTo(c,it.x,clamp(it.y+10,f.y0,f.y1));return}}
 else walkTo(c,clamp(c.x+rnd(-240,240),f.x0+40,f.x1-40),rnd(f.y0+10,f.y1-10))
}
function arrive(c){
 const p=c.plan;c.plan=null;if(!p)return
 if(p.go==='eat'&&p.it.state==='rest'&&G.ents.includes(p.it)){feed(c,p.it)}
 if(p.go==='bed')trySeat(c,p.st.x+90,p.st.y)
 if(p.go==='hug'&&p.to.el.isConnected){hug(c,p.to)}
 if(p.go==='tickle'&&p.to.el.isConnected){c.facing=p.to.x<c.x?-1:1;c.setExpr('happy',2);tickle(p.to)}
 if(p.go==='gift'&&p.it.state==='rest'&&G.ents.includes(p.it)){c.give(p.it);const sis=chars().find(o=>o.idx===0);if(sis){c.plan={go:'hand',to:sis};walkTo(c,sis.x+50,sis.y)}}
 if(p.go==='hand'&&c.holding&&p.to.el.isConnected){const it=c.holding;c.holding=null;p.to.give(it);bubble(p.to,'heart');satisfy(0,'fun',20);toast('Младшая принесла сестре подарок!')}
}
function hug(a,b){
 [a,b].forEach(c=>{c.setExpr('happy',2);if(c.idx>=0)satisfy(c.idx,'hug',LIFE_CFG.restore.hug)})
 burst('heart',(a.x+b.x)/2,Math.min(a.y,b.y)-a.height*.7,6);Sound.giggle()
}

// ---------- Родители ----------
function parentChar(key){return chars().find(c=>c.resident?.parent===key)}
function spawnParent(key,walkIn=true){
 const S=G.scene,a=activeChar(),c=new Char(PARENTS[key],{idx:-1})
 c.resident={guest:true,parent:key}
 if(walkIn){c.x=clamp(G.cam.x+G.cam.w+60,0,S.w);c.y=clamp(a?a.y+10:S.floor.y0+60,S.floor.y0,S.floor.y1);addEnt(c);walkTo(c,clamp((a?a.x:S.w/2)-120,S.floor.x0,S.floor.x1),c.y);setTimeout(()=>{c.setExpr('wave',1.5);bubble(c,'hi')},1400)}
 else{const p=S.party[0];c.x=clamp(p.x-180-(key==='dad'?90:0),S.floor.x0,S.floor.x1);c.y=clamp(p.y+14,S.floor.y0,S.floor.y1);addEnt(c)}
 return c
}
function callParent(key){
 if(life.parents[key]){const c=parentChar(key);if(c){burst('puff',c.x,c.y-60,8);removeEnt(c)}life.parents[key]=false;toast(PARENTS[key].name+' ушла по делам'.replace('ушла',key==='dad'?'ушёл':'ушла'))}
 else{life.parents[key]=true;spawnParent(key);toast(PARENTS[key].name+(key==='dad'?' уже идёт!':' уже идёт!'))}
 updatePeopleBar();save()
}
function giveToParent(par){
 const y=younger();if(!y)return
 if(y.holding)y.drop()
 stopCry(true);T.handoff=null
 burst('heart',par.x,par.y-par.height,6);Sound.giggle();par.setExpr('happy',1.5)
 burst('puff',y.x,y.y-40,8);removeEnt(y)
 life.younger=par.resident.parent;life.needs[1]=Object.assign(life.needs[1],Object.fromEntries(NEED_KEYS.map(k=>[k,Math.max(life.needs[1][k],LIFE_CFG.restore.parentsTo)])))
 if(state.who===1){state.who=0;G.active=0}
 toast(`${PARENTS[life.younger].name} забрал${life.younger==='dad'?'':'а'} младшую. Позвать её обратно — в телефоне`)
 // родитель уносит малышку и уходит
 life.parents[life.younger]=false
 walkTo(par,G.cam.x+G.cam.w+120,par.y);par.leaving=true
 updatePeopleBar();save()
}
function handToParents(){
 const y=younger();if(!y){toast('Младшая уже у родителей');return}
 let par=parentChar('mom')||parentChar('dad')
 if(!par){life.parents.mom=true;par=spawnParent('mom')}
 T.handoff={par,tries:0};walkTo(par,y.x-70,y.y);toast(par.p.name+' идёт за младшей')
}
function callYounger(){
 if(younger()){toast('Младшая уже здесь');return}
 const S=G.scene,a=activeChar(),from=life.younger
 life.younger='here'
 const c=new Char(state.people[1],{idx:1});c.x=clamp(G.cam.x-60,0,S.w);c.y=clamp(a?a.y+16:S.floor.y0+60,S.floor.y0,S.floor.y1);addEnt(c)
 walkTo(c,clamp((a?a.x:S.w/2)+90,S.floor.x0,S.floor.x1),c.y)
 setTimeout(()=>{if(c.el.isConnected){c.setExpr('wave',1.5);bubble(c,'hi')}},1500)
 toast((from&&PARENTS[from]?PARENTS[from].name+' привел'+(from==='dad'?'':'а')+' младшую. ':'')+'Сестрёнка снова с вами!')
 updatePeopleBar();save()
}
// отпустили младшую рядом с родителем — передать ему
function lifeRelease(c,fx,fy){
 if(c.idx<0)return false
 const o=chars().find(o=>o!==c&&(o.idx>=0)&&!o.hidden&&(o.state==='stand'||o.state==='walk')&&Math.abs(o.x-fx)<75&&fy>o.y-o.height&&fy<o.y+40)
 if(o&&!(c.idx===1&&chars().some(p=>p.resident?.parent&&Math.abs(p.x-fx)<70))){c.state='stand';c.x=clamp(o.x+(fx<o.x?-58:58),G.scene.floor.x0,G.scene.floor.x1);c.y=o.y;c.facing=c.x<o.x?1:-1;o.facing=-c.facing;o.target=null;o.state='stand';o.plan=null;hug(c,o);return true}
 if(c.idx!==1)return false
 const par=chars().find(o=>o.resident?.parent&&!o.leaving&&Math.abs(o.x-fx)<70&&fy>o.y-o.height-20&&fy<o.y+20)
 if(par){giveToParent(par);return true}
 return false
}

// ---------- Прятки (в каждом месте свои укрытия) ----------
const HIDE_SPOTS={
 town:[{n:'под ёлкой',x:560,y:20,w:220,h:270},{n:'за подарками',x:552,y:288,w:220,h:60},{n:'за горкой',x:1170,y:180,w:200,h:200}],
 home:[{n:'в шкафу',x:715,y:40,w:225,h:360},{n:'под одеялом',x:0,y:225,w:286,h:240},{n:'за шторой',x:600,y:40,w:110,h:300}],
 cafe:[{n:'за витриной',x:10,y:180,w:290,h:150},{n:'под столиком',x:730,y:270,w:160,h:170},{n:'за стойкой',x:296,y:170,w:100,h:300}],
 neighbor:[{n:'в шкафу',x:715,y:40,w:225,h:360},{n:'под одеялом',x:0,y:225,w:286,h:240}],
}
function startHide(){
 const y=younger(),spots=HIDE_SPOTS[G.id];if(!y||T.hidden||!spots||y.state==='held'||y.eating)return false
 if(y.seat||y.blanket)standUp(y)
 if(y.holding)y.drop()
 stopCry(true);T.game=null
 const spot=spots[Math.random()*spots.length|0]
 burst('puff',y.x,y.y-30,6);Sound.giggle();y.hidden=true;y.el.style.display='none';y.state='stand';y.target=null;y.plan=null
 T.hidden={spot,t:0,tries:0,peek:2.5}
 if(state.who===1){state.who=0;G.active=0}
 updatePeopleBar();careButtons();toast('Младшая спряталась! Найдите её: нажимайте туда, где можно спрятаться')
 return true
}
const inSpot=(s,p)=>p.x>s.x&&p.x<s.x+s.w&&p.y>s.y&&p.y<s.y+s.h
function lifeTapPoint(p){
 if(!T.hidden)return false
 const sp=T.hidden.spot
 if(inSpot(sp,p)){foundHide();return true}
 if((HIDE_SPOTS[G.id]||[]).some(s=>inSpot(s,p))||G.scene.hotspots.some(h=>!h.act.startsWith('go:')&&inSpot(h,p))){
  T.hidden.tries++;Sound.tone(700,900,.08,'triangle',.05,.2)
  toast(T.hidden.tries>1?`Здесь никого. Хихиканье слышно ${sp.n}…`:'Здесь никого нет. Смотрите, где мелькает бантик');return true}
 return false
}
function lifeHotspot(h,p){return T.hidden?lifeTapPoint(p):false}
function foundHide(){
 const y=younger(),sp=T.hidden?.spot;T.hidden=null;T.hideNext=LIFE_CFG.hide.everySec
 if(!y||!sp)return
 const f=G.scene.floor
 y.hidden=false;y.el.style.display='';y.x=clamp(sp.x+sp.w/2,f.x0,f.x1);y.y=pushFront(y.x,f.y0+30);y.hopV=650;y.hop=.1
 burst('puff',y.x,y.y-50,8);burst('heart',y.x,y.y-60,6);Sound.giggle();y.setExpr('happy',2);bubble(y,'wow')
 satisfy(1,'fun',40)
 const sis=chars().find(c=>c.idx===0);if(sis){sis.plan={go:'hug',to:y};walkTo(sis,y.x-60,y.y)}
 if(!life.rewards.hideTree){life.rewards.hideTree=true;state.coins+=LIFE_CFG.hide.coins;coinUI();Sound.coin();toast(`Нашли ${sp.n}! +${LIFE_CFG.hide.coins} монет`)}
 else toast(`Нашли ${sp.n}!`)
 updatePeopleBar();careButtons();save()
}
function giveUpHide(){if(T.hidden){const n=T.hidden.spot.n;T.hidden.tries=99;foundHide();toast('Она пряталась '+n+'!')}}
function cancelHide(){const y=younger();if(T.hidden){T.hidden=null;if(y){y.hidden=false;y.el.style.display=''}}}

// ---------- Такт жизни (два раза в секунду, а не в каждом кадре — бережём слабые телефоны) ----------
function lifeTick(dt){
 T.acc+=dt
 // перехват: подержать на руках
 const k=T.crying
 if(k&&k.c.state==='held'){k.hug+=dt;if(k.hug>LIFE_CFG.restore.hugAfterSec){satisfy(k.c.idx,'hug',LIFE_CFG.restore.hug)}}
 if(T.acc<.5)return
 const step=T.acc;T.acc=0
 // прибытие по плану и родитель, идущий за младшей
 for(const c of chars()){
  if(c.plan&&c.state==='stand')arrive(c)
  if(c.leaving&&c.state==='stand'){removeEnt(c)}
 }
 if(T.handoff){const par=T.handoff.par,y=younger();if(!par.el.isConnected||!y)T.handoff=null;else if(par.state==='stand'&&Math.abs(par.x-y.x)<200)giveToParent(par);else if(par.state==='stand'){if(++T.handoff.tries>6)giveToParent(par);else walkTo(par,y.x-70,y.y)}}
 if(T.hidden){const H=T.hidden;H.t+=step;H.peek-=step
  if(H.peek<=0){H.peek=rnd(2.5,4);const sp=H.spot,x=sp.x+rnd(.2,.8)*sp.w,y=sp.y+sp.h*rnd(.35,.8)
   particle('<text font-size="22" text-anchor="middle">🎀</text>',x,y,{vx:0,vy:-25,grav:0,life:1.2,vr:0});Sound.tone(800,1100,.07,'triangle',.05)}}
 if(T.game){const g=T.game,y=younger()
  if(!y||G.t>g.until){if(g.kind==='tag'&&y){y.speedK=1;toast('Младшая устала бегать — ничья!')}T.game=null}
  else if(g.kind==='tag'&&y.state==='stand')runAway(y)
  else if(g.kind==='dance'){for(const c of chars())if((c.idx>=0||c.resident?.parent)&&c.state==='stand'){c.hopV=360;c.hop=.1;c.facing*=-1}if(Math.random()<.5)burst('note',y.x,y.y-y.height,2)}}
 // сидит за столиком, а рядом угощение — берёт и ест сама
 for(const c of chars()){if(c.idx<0||c.state!=='sit'||c.eating||c.holding)continue
  const f=items().find(it=>it.state==='rest'&&ITEMS[it.type].food&&Math.abs(it.x-c.x)<190&&it.y<c.y);if(f&&Math.random()<.5){feed(c,f);bubble(c,'heart')}}
 // самостоятельность
 for(const c of chars()){if(c.idx<0||c.hidden)continue;c.thinkAt=c.thinkAt??G.t+rnd(...LIFE_CFG.autonomy.everySec);if(G.t>c.thinkAt){c.thinkAt=G.t+rnd(...LIFE_CFG.autonomy.everySec);think(c)}}
 careButtons()
 if(!live())return
 // часы и потребности
 const mins=step/60
 life.min+=mins;drawClock()
 for(const i of [0,1]){
  const c=chars().find(c=>c.idx===i),n=life.needs[i]
  if(i===1&&life.younger!=='here'){NEED_KEYS.forEach(k=>n[k]=Math.max(n[k],LIFE_CFG.restore.parentsTo));continue}
  if(!c||c.hidden)continue
  for(const key of NEED_KEYS){if(!hasNeed(i,key))continue;n[key]=Math.max(0,n[key]-LIFE_CFG.needs[key].perMin*mins*(c.state==='lie'&&key==='sleep'?0:1))}
  if(c.state==='lie')n.sleep=Math.min(100,n.sleep+LIFE_CFG.restore.sleepPerSec*step)
  if(c.state==='sit'||c.state==='slide'||c.state==='skate')n.fun=Math.min(100,n.fun+3*step)
  // старшая не плачет: показывает настроение и при необходимости заботится о себе сама
  if(i===0&&!c.expr&&Math.random()<step*.08){const low=NEED_KEYS.filter(k=>hasNeed(0,k)&&n[k]<LIFE_CFG.older.low)[0];if(low){c.setExpr(low==='sleep'?'tired':'sad',1.8);bubble(c,`<text font-size="18" text-anchor="middle" y="6">${LIFE_CFG.needs[low].icon}</text>`)}}
 }
 // плач младшей
 const y=younger()
 if(T.crying){
  const kk=T.crying;kk.t+=step
  if(!y||kk.c!==y){T.crying=null}
  else{
   if(y.state==='lie'&&kk.cause==='sleep')stopCry()
   else if(kk.t>LIFE_CFG.cry.maxSec){stopCry(true);y.setExpr('tired',2);toast('Младшая успокоилась сама, но всё ещё грустит')}
   else{y.setExpr('sad',1);if(Math.random()<step*.9)particle('<path d="M0 -5Q4 1 0 4Q-4 1 0 -5Z" fill="#7cc3f0" stroke="#fff" stroke-width=".8"/>',headPoint(y).x+rnd(-12,12),headPoint(y).y+30,{vx:rnd(-30,30),vy:-30,grav:300,life:.8,vr:0});if(Math.random()<step*.25)Sound.tone(560,420,.35,'triangle',.04)}
  }
 }else if(y&&!y.hidden&&y.state!=='held'){
  T.cryNext-=step
  const cause=lowestNeed(1)
  if(cause&&T.cryNext<=0&&!(cause==='sleep'&&y.state==='lie'))startCry(y,cause)
 }
 // прятки: только на улице, не во время плача и не слишком часто
 if(!T.hidden&&!T.crying&&!T.game){T.hideNext-=step;if(T.hideNext<=0){T.hideNext=LIFE_CFG.hide.everySec;startHide()}}
 if(Math.random()<step*.1)saveSoon()
}

// ---------- Телефон и шкалы ----------
function needsHtml(){
 return [0,1].map(i=>{const p=state.people[i],n=life.needs[i]
  const away=i===1&&life.younger!=='here'
  return `<div class="needs"><div class="nhead">${portraitSvg(p)}<b>${p.name}</b>${away?`<small>у родителей</small>`:''}</div>${NEED_KEYS.filter(k=>hasNeed(i,k)).map(k=>`<div class="nrow"><span>${LIFE_CFG.needs[k].icon} ${LIFE_CFG.needs[k].name}</span><i><em style="width:${Math.round(n[k])}%;background:${n[k]<25?'#ee6b8b':n[k]<55?'#ffc35c':'#5cc685'}"></em></i></div>`).join('')}</div>`}).join('')
}
function phonePanel(){
 const y=!!younger(),away=life.younger!=='here'
 panel('Телефон',`<div class="grid">
 <button data-a="guest"><span class="big">${state.guest?'👋':'📞'}</span>${state.guest?'Отпустить гостью':'Позвать гостью'}</button>
 <button data-a="mom"><span class="big">${life.parents.mom?'👋':'👩'}</span>${life.parents.mom?'Мама, пока!':'Позвать маму'}</button>
 <button data-a="dad"><span class="big">${life.parents.dad?'👋':'👨'}</span>${life.parents.dad?'Папа, пока!':'Позвать папу'}</button>
 ${away?'<button data-a="younger"><span class="big">🧒</span>Позвать сестрёнку</button>':y?'<button data-a="handoff"><span class="big">🤲</span>Отдать младшую родителям</button>':''}
 ${y?'<button data-a="hide"><span class="big">🙈</span>Поиграть в прятки</button>':''}
 <button data-a="needs"><span class="big">💗</span>Как дела?</button></div>
 <p class="hint">Младшую можно и просто перенести пальцем к маме или папе.</p>`)
}
function lifeAction(a){
 if(a==='mom'||a==='dad'){callParent(a);$('#panel').hidden=true;return true}
 if(a==='handoff'){handToParents();$('#panel').hidden=true;return true}
 if(a==='younger'){callYounger();$('#panel').hidden=true;return true}
 if(a==='hide'){if(!startHide())toast('Сейчас не получится — младшая занята');$('#panel').hidden=true;return true}
 if(a.startsWith('g:')){$('#panel').hidden=true;playGame(a.slice(2));return true}
 if(a.startsWith('order:')){$('#panel').hidden=true;order(a.slice(6));return true}
 if(a==='needs'){panel('Как дела?',needsHtml()+`<p class="hint">${live()?'Шкалы — подсказка. Обычно всё видно по лицу и звукам.':'Сейчас свободная игра: потребности не меняются.'}</p>`);return true}
 return false
}

// ---------- Сцена ----------
function lifeScene(){
 if(T.hidden)cancelHide()
 T.game=null
 if(T.crying&&!T.crying.c.el.isConnected)T.crying=null
 for(const k of ['mom','dad'])if(life.parents[k]&&!parentChar(k))spawnParent(k,false)
 T.handoff=null
 drawClock()
}
window.addEventListener('load',drawClock)
