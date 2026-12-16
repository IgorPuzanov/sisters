// Чат Игра · движок сцены: персонажи, предметы, физика захвата и падения, камера.
'use strict'
const $=s=>document.querySelector(s)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const lerp=(a,b,t)=>a+(b-a)*t
const rnd=(a,b)=>a+Math.random()*(b-a)
const DEG=180/Math.PI
const svg=$('#scene')
const L={bg:null,ents:null,fx:null,debug:null}
const G={scene:null,id:'town',ents:[],cam:{x:0,vx:0,w:960,h:560,y:0,follow:null},drag:null,t:0,active:0,order:'',lightOff:false,paused:false}
let entSeq=0

// ---------- Звук (синтез, без файлов) ----------
const Sound={ctx:null,on:true,
 init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{}},
 tone(f1,f2,dur,type='sine',vol=.18,delay=0){
  if(!this.on||!this.ctx)return
  const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain()
  o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+dur)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+dur)
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+.02)
 },
 noise(dur=.12,vol=.15,freq=700){
  if(!this.on||!this.ctx)return
  const c=this.ctx,n=c.sampleRate*dur,buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0)
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
  s.buffer=buf;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol
  s.connect(f).connect(g).connect(c.destination);s.start()
 },
 pick(){this.tone(420,820,.13,'sine',.16)},
 drop(){this.noise(.1,.22,420);this.tone(180,90,.12,'sine',.12)},
 soft(){this.noise(.08,.12,900)},
 giggle(){[0,.09,.18].forEach((d,i)=>this.tone(700+i*90,900+i*120,.08,'triangle',.09,d))},
 chomp(){this.noise(.07,.18,1500)},
 coin(){this.tone(988,988,.09,'square',.06);this.tone(1319,1319,.25,'square',.06,.08)},
 pop(){this.tone(300,1200,.09,'sine',.14)},
 whee(){this.tone(500,1300,.5,'triangle',.08)},
 snore(){this.tone(110,90,.5,'sawtooth',.025)},
 door(){this.tone(523,523,.1,'triangle',.08);this.tone(784,784,.18,'triangle',.08,.1)},
}

// ---------- Камера ----------
function viewSize(){
 const r=svg.getBoundingClientRect(),S=G.scene
 let h=S.view.h,w=h*r.width/Math.max(1,r.height)
 if(w>S.w){w=S.w;h=Math.min(560,w*r.height/r.width)}
 return {w,h,r}
}
function applyCamera(){
 const S=G.scene,{w,h}=viewSize()
 G.cam.w=w;G.cam.h=h
 G.cam.x=clamp(G.cam.x,0,S.w-w)
 const y=clamp(S.view.y+(S.view.h-h)/2,0,560-h)
 G.cam.y=y
 svg.setAttribute('viewBox',`${G.cam.x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`)
}
function centerOn(x,instant){const t=x-G.cam.w/2;if(instant)G.cam.x=t;else G.cam.follow=t}
function worldPoint(cx,cy){
 const m=svg.getScreenCTM();return new DOMPoint(cx,cy).matrixTransform(m.inverse())
}

// ---------- Сущности ----------
class Char{
 constructor(p,opts={}){
  this.id=++entSeq;this.kind='char';this.p=p;this.idx=opts.idx??-1;this.resident=opts.resident||null
  this.x=p.x??480;this.y=p.y??480;this.depth=this.y
  this.state='stand';this.facing=1;this.flip=1;this.walkPh=0;this.target=null
  this.theta=0;this.omega=0;this.squash=0;this.vy=0;this.hop=0;this.hopV=0
  this.expr='';this.exprUntil=0;this.blinkAt=G.t+rnd(1,4);this.ph=Math.random()*9
  this.holding=null;this.seat=null;this.eating=null;this.nextWander=G.t+rnd(3,8);this.skateT=0
  this.el=el('g',{class:'ent char','data-id':this.id})
  this.shadow=el('ellipse',{class:'shadow',rx:40,ry:9,fill:'url(#shadow)'})
  this.root=el('g',{class:'root'});this.flipG=el('g');this.body=el('g')
  this.root.append(this.flipG);this.flipG.append(this.body);this.el.append(this.shadow,this.root)
  this.build()
 }
 get s(){return AGE_SCALE[this.p.age??4]*(this.p.scale||1)*(G.scene?.charScale||1)}
 build(){
  const held=this.holding
  this.body.innerHTML=dollSvg(this.p)
  this.parts={pose:this.body.querySelector('.pose'),legs:this.body.querySelector('.legs'),
   leg:[...this.body.querySelectorAll('.leg')],arm:[...this.body.querySelectorAll('.arm')],
   head:this.body.querySelector('.head'),headin:this.body.querySelector('.headin'),face:this.body.querySelector('.face'),hand:this.body.querySelector('.hand')}
  this.neck=+(this.parts.head?.dataset.neck||-138)
  this.faceKey=null
  if(held)this.give(held,true)
 }
 setExpr(f,dur=1.4){this.expr=f;this.exprUntil=G.t+dur}
 face(){
  let f=this.expr&&G.t<this.exprUntil?this.expr:''
  if(this.state==='lie')f='sleep'
  else if(this.state==='held')f=f||'lift'
  else if(this.state==='fall')f='surprise'
  else if(this.eating)f=(G.t*6|0)%2?'eat':'happy'
  if(!f&&G.t>this.blinkAt){f='blink';if(G.t>this.blinkAt+.13)this.blinkAt=G.t+rnd(2.2,5.5)}
  if(f!==this.faceKey){this.faceKey=f;if(this.parts.face)this.parts.face.innerHTML=faceSvg(this.p,f)}
 }
 // Высота точки на теле (для захвата и мимики), в единицах сцены
 get height(){return (-this.neck+95)*this.s}
 give(item,silent){
  if(this.holding&&this.holding!==item)this.drop()
  this.holding=item;item.state='inhand';item.owner=this
  const hand=this.parts.hand
  if(hand){hand.append(item.el);item.root.setAttribute('transform',`scale(${(1/this.s).toFixed(3)}) translate(0 8)`);item.shadow.style.display='none'}
  if(!silent){Sound.pop();this.setExpr('happy',1);window.lifeGot?.(this,item)}
 }
 drop(){
  const it=this.holding;if(!it)return
  this.holding=null;it.owner=null
  L.ents.append(it.el);it.shadow.style.display=''
  it.x=this.x+30*this.s*this.flip;it.y=this.y-60*this.s;it.state='fall';it.vy=-120;it.vx=80*this.flip
  it.land=landingFor(it.x,this.y)
 }
}
class Item{
 constructor(kind,x,y,opts={}){
  this.id=++entSeq;this.kind='item';this.type=kind;this.x=x;this.y=y;this.depth=opts.depth??y
  this.state='rest';this.vx=0;this.vy=0;this.bites=0;this.rot=0;this.vr=0;this.owner=null;this.land=null
  this.el=el('g',{class:'ent item','data-id':this.id})
  this.shadow=el('ellipse',{class:'shadow',rx:ITEMS[kind].w*.55,ry:5,fill:'url(#shadow)'})
  this.root=el('g',{class:'root'})
  this.el.append(this.shadow,this.root);this.draw()
 }
 draw(){this.root.innerHTML=itemSvg(this.type,this.bites)}
}
class Occluder{
 constructor(o,i){
  this.kind='occ';this.depth=o.depth;this.id='o'+i
  this.el=el('g',{class:'occ','pointer-events':'none'},`<clipPath id="occ${i}"><polygon points="${o.poly}"/></clipPath><g clip-path="url(#occ${i})">${G.scene.bg()}</g>`)
 }
}

// Нельзя встать «внутри» мебели: если ступни оказались за стойкой, витриной, столом или кроватью,
// героиня встаёт перед ней. Так её не обрезает по пояс.
function pushFront(x,y){
 const S=G.scene
 for(const o of S.occluders){
  const xs=o.xs||(o.xs=o.poly.split(' ').map(p=>+p.split(',')[0]))
  if(x>Math.min(...xs)+8&&x<Math.max(...xs)-8&&y<o.depth+4)y=Math.min(S.floor.y1,o.depth+8)
 }
 return y
}
function landingFor(x,fromY,isItem=true){
 const S=G.scene
 if(isItem){
  let best=null
  for(const s of S.surfaces)if(x>=s.x0&&x<=s.x1&&s.y>=fromY-14&&(!best||s.y<best.y))best=s
  if(best&&(fromY<S.floor.y0-20))return {y:best.y,depth:best.depth,surface:best}
 }
 const y=pushFront(x,clamp(Math.max(fromY,S.floor.y0+8),S.floor.y0,S.floor.y1))
 return {y,depth:y}
}

// ---------- Частицы и пузыри ----------
const fx=[]
function particle(html,x,y,o={}){
 const g=el('g',{'pointer-events':'none'},html);L.fx.append(g)
 fx.push({g,x,y,vx:o.vx??rnd(-40,40),vy:o.vy??rnd(-120,-40),g2:o.grav??200,life:o.life??.9,t:0,rot:o.rot??0,vr:o.vr??rnd(-90,90),s0:o.s??1,follow:o.follow,oy:o.oy??0,fade:o.fade??true,grow:o.grow??0})
}
const HEART='<path d="M0 6C-14 -4 -9 -14 0 -7C9 -14 14 -4 0 6Z" fill="#ff7d9c" stroke="#fff" stroke-width="1.6"/>'
const STAR='<path d="M0 -9L2.6 -2.8L9 -2.6L4 1.6L5.6 8L0 4.4L-5.6 8L-4 1.6L-9 -2.6L-2.6 -2.8Z" fill="#ffd35c" stroke="#fff" stroke-width="1.3"/>'
const PUFF='<circle r="9" fill="#fffaf4" opacity=".9"/>'
const CRUMB='<circle r="2.6" fill="#d8904e"/>'
const NOTE='<path d="M-3 6a4 3 0 1 1 3 -3V-9L8 -11V-6L0 -4" fill="#9561ca" stroke="#fff" stroke-width="1"/>'
const FLAKE='<circle r="3" fill="#fff"/>'
function burst(kind,x,y,n=6){
 for(let i=0;i<n;i++){
  if(kind==='puff')particle(PUFF,x+rnd(-30,30),y-rnd(0,8),{vx:rnd(-70,70),vy:rnd(-40,-10),grav:0,life:.55,grow:1.2})
  if(kind==='heart')particle(HEART,x+rnd(-20,20),y,{vx:rnd(-30,30),vy:rnd(-150,-80),grav:-20,life:1.3})
  if(kind==='star')particle(STAR,x+rnd(-20,20),y,{vx:rnd(-160,160),vy:rnd(-260,-120),grav:420,life:1})
  if(kind==='crumb')particle(CRUMB,x,y,{vx:rnd(-90,90),vy:rnd(-140,-40),grav:700,life:.7})
  if(kind==='note')particle(NOTE,x+rnd(-15,15),y,{vx:rnd(-25,25),vy:rnd(-90,-60),grav:0,life:1.4})
  if(kind==='snow')particle(FLAKE,x+rnd(-110,110),y+rnd(-40,140),{vx:rnd(-30,30),vy:rnd(20,120),grav:60,life:1.6})
 }
}
function bubble(ch,icon){
 const ico={heart:HEART,star:STAR,note:NOTE,zzz:'<text font-size="16" font-weight="800" fill="#7c6ab8" text-anchor="middle" y="6">Zz</text>',wow:'<text font-size="20" font-weight="900" fill="#e0567f" text-anchor="middle" y="7">!</text>',cocoa:'<g transform="scale(.5) translate(0 20)">'+itemPic('cocoa')+'</g>',hi:'<text font-size="13" font-weight="800" fill="#b04f7a" text-anchor="middle" y="5">Привет!</text>'}[icon]||icon
 const w=icon==='hi'?62:34
 particle(`<g class="bub"><path d="M${-w/2} -14Q${-w/2} -30 0 -30Q${w/2} -30 ${w/2} -14Q${w/2} 2 6 2L0 10L-4 2Q${-w/2} 2 ${-w/2} -14Z" fill="#fffaf5" stroke="#e7c4d6" stroke-width="2"/><g transform="translate(0 -14)">${ico}</g></g>`,0,0,{vx:0,vy:0,grav:0,life:1.6,vr:0,follow:ch,fade:true})
}
function stepFx(dt){
 for(let i=fx.length-1;i>=0;i--){
  const p=fx[i];p.t+=dt
  if(p.t>=p.life){p.g.remove();fx.splice(i,1);continue}
  let x,y
  if(p.follow){const c=p.follow;const top=headPoint(c);x=top.x+18;y=top.y-14-Math.min(1,p.t*6)*6}
  else{p.vy+=p.g2*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;x=p.x;y=p.y}
  const k=p.t/p.life,sc=p.s0*(1+p.grow*k)*(p.follow?Math.min(1,p.t*8):1)
  p.g.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${p.rot.toFixed(0)}) scale(${sc.toFixed(2)})`)
  if(p.fade)p.g.setAttribute('opacity',k>.7?((1-k)/.3).toFixed(2):1)
 }
}
function headPoint(c){
 const h=c.height
 if(c.state==='lie')return {x:c.x+h*.6,y:c.y-20}
 if(c.state==='held'&&c.grab){const a=c.theta,dx=0,dy=-h-c.grab.gy;return {x:c.grab.fx+(-c.grab.gx)*Math.cos(a)-dy*Math.sin(a),y:c.grab.fy+(-c.grab.gx)*Math.sin(a)+dy*Math.cos(a)}}
 return {x:c.x,y:c.y-h-c.hop}
}

// ---------- Мир ----------
function chars(){return G.ents.filter(e=>e.kind==='char')}
function items(){return G.ents.filter(e=>e.kind==='item')}
function addEnt(e){G.ents.push(e);L.ents.append(e.el);return e}
function removeEnt(e){const i=G.ents.indexOf(e);if(i>=0)G.ents.splice(i,1);e.el.remove();if(e.owner)e.owner.holding=null}

function charAt(x,y,except){
 let best=null,bd=1e9
 for(const c of chars()){
  if(c===except||c.state==='held'||c.hidden)continue
  const h=c.height,top=c.y-h
  if(c.state==='lie'){if(Math.abs(y-c.y+20)<45&&x>c.x-10&&x<c.x+h+10)return c;continue}
  if(Math.abs(x-c.x)<52*c.s&&y<c.y+10&&y>top-10){const d=Math.abs(x-c.x);if(d<bd){bd=d;best=c}}
 }
 return best
}

// ---------- Покадровое обновление ----------
function updateChar(c,dt){
 const S=G.scene,s=c.s,t=G.t+c.ph
 c.face()
 // разворот лицом по ходу движения
 c.flip=lerp(c.flip,c.facing,Math.min(1,dt*12))
 let rootT,poseT='',legsT='',legA=[0,0],legY=[0,0],armA=[4,4],headA=0,shadowX=c.x,shadowY=c.y,shadowK=1
 if(c.state==='walk'&&c.target){
  const dx=c.target.x-c.x,dy=c.target.y-c.y,d=Math.hypot(dx,dy),sp=(c.p.age===1?70:c.p.age===0?50:150)*(c.speedK||1)*dt
  if(Math.abs(dx)>4)c.facing=dx<0?-1:1
  if(d<=sp){c.x=c.target.x;c.y=c.target.y;c.target=null;c.state='stand';if(c.idx>=0)saveSoon()}
  else{c.x+=dx/d*sp;c.y+=dy/d*sp;if(!c.resident?.behind){const fy=pushFront(c.x,c.y);if(fy>c.y)c.y=lerp(c.y,fy,Math.min(1,dt*10))}}
  c.walkPh+=dt*9
 }
 if(c.state==='held'){
  const g=c.grab
  const land=landingFor(c.x,c.y,false),air=land.y-(g.fy-g.gy)
  // у самой земли героиню «ведут»: она стоит прямо и шагает; в воздухе — висит и мягко качается
  const ground=air<34
  const target=ground?clamp(-g.vx*.0006,-.12,.12):clamp(-g.vx*.0022,-0.9,0.9)
  c.omega+=((target-c.theta)*55-c.omega*7)*dt
  c.theta+=c.omega*dt
  rootT=`translate(${g.fx.toFixed(1)} ${g.fy.toFixed(1)}) rotate(${(c.theta*DEG).toFixed(1)}) translate(${(-g.gx).toFixed(1)} ${(-g.gy).toFixed(1)})`
  const nx=g.fx-g.gx
  c.stepPh=(c.stepPh||0)+Math.abs(nx-c.x)*.075
  if(Math.abs(nx-c.x)>.3)c.facing=nx<c.x?-1:1
  c.x=nx;c.y=g.fy-g.gy
  const speed=Math.abs(g.vx)
  if(ground&&speed>25){
   // шаги в такт движению пальца
   const w=c.stepPh
   legY=[Math.max(0,Math.sin(w))*10,Math.max(0,-Math.sin(w))*10];legA=[Math.sin(w)*3,-Math.sin(w)*3]
   armA=[-Math.sin(w)*16+4,Math.sin(w)*16+4];headA=Math.sin(w)*2
  }else if(ground){
   armA=[-8,-8];legA=[0,0];legY=[0,0]
  }else{
   // висит: ноги вместе и чуть отстают от движения, руки приподняты (как когда берут на руки)
   const lag=clamp(-c.omega*5,-7,7),dang=Math.sin(G.t*3.1+c.ph)*1.5
   legA=[lag+dang,lag-dang];legY=[0,0]
   armA=[-34+Math.sin(G.t*2.6)*4,-34+Math.sin(G.t*2.6+1.3)*4]
   headA=-c.theta*DEG*.4
   poseT='scale(.98 1.03)'
  }
  if(c.holding)armA[1]=-40
  shadowY=land.y;shadowK=clamp(1-air/400,.35,1)
  c.depth=1e5
 }else if(c.state==='fall'){
  c.vy+=2600*dt;c.y+=c.vy*dt
  c.omega+=((0-c.theta)*60-c.omega*8)*dt;c.theta+=c.omega*dt
  if(c.y>=c.land){
   c.y=c.land;c.state='stand';c.squash=clamp(c.vy/900,.3,1)
   burst('puff',c.x,c.y,c.vy>700?6:3);c.vy>500?Sound.drop():Sound.soft()
   c.setExpr(c.vy>900?'surprise':'happy',.8);c.theta=0;c.omega=0;if(c.idx>=0)saveSoon()
  }
  rootT=`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(c.theta*DEG).toFixed(1)})`
  legA=[-7,7];legY=[3,3];armA=[-85,-85];shadowY=c.land;shadowK=clamp(1-(c.land-c.y)/400,.35,1);c.depth=c.land
 }else if(c.state==='sit'){
  const st=c.seat
  rootT=`translate(${st.x} ${st.fy.toFixed(1)})`
  poseT='translate(0 26)';legsT='translate(0 -26)'
  legA=[Math.sin(t*2.2)*5,Math.sin(t*2.2+1.6)*5];legY=[Math.max(0,Math.sin(t*2.2))*3,Math.max(0,Math.sin(t*2.2+1.6))*3];armA=[10,10];headA=Math.sin(t*.9)*3
  shadowK=0;c.depth=st.depth
 }else if(c.state==='lie'){
  const st=c.seat
  rootT=`translate(${st.x} ${st.y}) rotate(90) scale(.7)`
  poseT=`scale(1 ${1+Math.sin(G.t*1.8)*.012})`;armA=[6,6];headA=-6
  shadowK=0;c.depth=st.depth??470
  if(!c.blanket){c.blanket=el('g',{'pointer-events':'none'},`<clipPath id="bl${c.id}"><rect x="${st.x-16}" y="${st.y-34}" width="${c.height*.36+16}" height="72" rx="22"/></clipPath><g clip-path="url(#bl${c.id})"><svg x="${st.x-16}" y="${st.y-34}" width="${c.height*.36+16}" height="72" viewBox="20 282 200 60" preserveAspectRatio="none">${G.scene.bg()}</svg></g><rect x="${st.x-16}" y="${st.y-34}" width="${c.height*.36+16}" height="72" rx="22" fill="none" stroke="#fff4e4" stroke-width="3" stroke-dasharray="5 4"/>`);c.el.append(c.blanket)}
  if(Math.random()<dt*.5){particle('<text font-size="17" font-weight="800" fill="#8e7bd0">z</text>',st.x+c.height*.62,st.y-40,{vx:rnd(10,30),vy:-40,grav:0,life:1.6,vr:0});if(Math.random()<.3)Sound.snore()}
 }else if(c.state==='slide'){
  c.slideT+=dt*1.25
  const P=c.seat.path,k=clamp(c.slideT,0,1)*(P.length-1),i=Math.min(P.length-2,k|0),f=k-i
  c.x=lerp(P[i][0],P[i+1][0],f);c.y=lerp(P[i][1],P[i+1][1],f)
  rootT=`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(-14)`
  legsT='translate(0 -26)';poseT='translate(0 26)';armA=[-110,-110];c.facing=-1
  c.depth=c.y+40;shadowK=.5
  if(c.slideT>=1){c.state='fall';c.land=clamp(c.y+30,S.floor.y0,S.floor.y1);c.vy=50;c.seat=null}
 }else if(c.state==='skate'){
  c.skateT+=dt*.9
  const st=c.seat;c.x=st.cx+Math.cos(c.skateT)*st.rx;c.y=st.cy+Math.sin(c.skateT)*st.ry
  c.facing=Math.sin(c.skateT)>0?-1:1
  rootT=`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(-c.facing*6).toFixed(1)})`
  legA=[Math.sin(c.skateT*4)*6,-4];legY=[Math.max(0,Math.sin(c.skateT*4))*9,0];armA=[-50,-50];c.depth=c.y;shadowY=c.y
 }
 if(!rootT){
  // стоит или идёт
  if(c.hopV||c.hop>0){c.hopV-=2200*dt;c.hop=Math.max(0,c.hop+c.hopV*dt);if(c.hop===0&&c.hopV<0){c.hopV=0;c.squash=.35}}
  const walking=c.state==='walk'
  const bob=walking?Math.abs(Math.sin(c.walkPh))*5:0
  rootT=`translate(${c.x.toFixed(1)} ${(c.y-c.hop-bob).toFixed(1)})`
  if(walking){
   const w=c.walkPh
   legY=[Math.max(0,Math.sin(w))*10,Math.max(0,-Math.sin(w))*10];legA=[Math.sin(w)*3,-Math.sin(w)*3]
   armA=[-Math.sin(w)*18+4,Math.sin(w)*18+4];headA=Math.sin(w)*2
  }else{
   armA=[5+Math.sin(t*1.7)*3,5+Math.sin(t*1.7+1)*3];headA=Math.sin(t*1.1)*2.5
   poseT=`translate(0 ${(Math.sin(t*2.4)*.6).toFixed(2)})`
  }
  if(c.eating){armA[1]=-75+Math.sin(G.t*14)*8;headA=Math.sin(G.t*14)*4}
  else if(c.holding)armA[1]=-38+Math.sin(t*2)*4
  if(c.expr==='wave'&&G.t<c.exprUntil)armA[1]=-135+Math.sin(G.t*16)*15
  if(c.expr==='happy'&&G.t<c.exprUntil&&!c.holding)armA=[-40+Math.sin(G.t*10)*10,-40-Math.sin(G.t*10)*10]
  c.depth=c.y;shadowK=clamp(1-c.hop/200,.4,1)
 }
 if(c.squash>0){c.squash=Math.max(0,c.squash-dt*3.2);const q=Math.sin(c.squash*Math.PI)*c.squash
  poseT+=` scale(${(1+q*.16).toFixed(3)} ${(1-q*.2).toFixed(3)})`}
 c.root.setAttribute('transform',rootT)
 c.flipG.setAttribute('transform',`scale(${c.flip.toFixed(3)} 1)`)
 c.body.setAttribute('transform',`scale(${s.toFixed(3)})`)
 const P=c.parts
 if(P.pose)P.pose.setAttribute('transform',poseT)
 if(P.legs)P.legs.setAttribute('transform',legsT)
 // пружинки: суставы мягко догоняют нужную позу, без рывков
 const J=c.j||(c.j={la:[0,0],lav:[0,0],ly:[0,0],lyv:[0,0],aa:[4,4],aav:[4,4].map(()=>0),ha:0,hav:0})
 const spring=(cur,vel,i,target,k,d)=>{if(!dt){cur[i]=target;return}vel[i]+=((target-cur[i])*k-vel[i]*d)*dt;cur[i]+=vel[i]*dt}
 for(let i=0;i<2;i++){spring(J.la,J.lav,i,legA[i],260,18);spring(J.ly,J.lyv,i,legY[i],420,26);spring(J.aa,J.aav,i,armA[i],170,13)}
 const hp=hipPivot(c.p.outfit||0)
 P.leg.forEach((l,i)=>l.setAttribute('transform',`translate(0 ${(-Math.max(-2,J.ly[i])).toFixed(1)}) rotate(${clamp(J.la[i],-10,10).toFixed(1)} ${hp[0]} ${hp[1].toFixed(1)})`))
 P.arm.forEach((a,i)=>a.setAttribute('transform',`rotate(${J.aa[i].toFixed(1)} ${SHOULDER[0]} ${SHOULDER[1]})`))
 if(P.headin)P.headin.setAttribute('transform',`rotate(${headA.toFixed(1)} 0 38)`)
 if(shadowK>0){c.shadow.style.display='';c.shadow.setAttribute('cx',shadowX.toFixed(1));c.shadow.setAttribute('cy',(shadowY+2).toFixed(1));c.shadow.setAttribute('rx',(46*s*shadowK).toFixed(1));c.shadow.setAttribute('ry',(10*s*shadowK).toFixed(1));c.shadow.setAttribute('opacity',shadowK.toFixed(2))}
 else c.shadow.style.display='none'
 // еда
 if(c.eating){
  const e=c.eating
  e.t+=dt
  if(e.t>e.next){e.next+=.5;const it=e.item;it.bites++;const h=headPoint(c);if(ITEMS[it.type].drink){Sound.tone(500,380,.12,'sine',.05);if(it.bites===2)bubble(c,'heart')}else{Sound.chomp();burst('crumb',h.x,h.y+35,4)}
   if(it.bites>=3){removeEnt(it);if(c.holding===it)c.holding=null;c.eating=null;window.lifeAte?.(c);c.setExpr('happy',1.6);burst('heart',h.x,h.y,5);Sound.giggle();bubble(c,'heart')}
   else it.draw()}
 }
 // бродилка жителей
 if(c.resident&&!c.resident.stay&&c.state==='stand'&&G.t>c.nextWander&&!G.drag){
  c.nextWander=G.t+rnd(4,10)
  const f=S.floor
  if(Math.random()<.25){c.setExpr('wave',1.3);bubble(c,Math.random()<.5?'note':'heart')}
  else walkTo(c,clamp(c.x+rnd(-260,260),f.x0+60,f.x1-60),rnd(f.y0+20,f.y1-10))
 }
}
function updateItem(it,dt){
 if(it.state==='inhand')return
 if(it.state==='held'){
  const g=it.grab
  it.vr+=((-g.vx*.03-it.rot)*40-it.vr*6)*dt;it.rot+=it.vr*dt
  it.x=g.fx;it.y=g.fy+16
  const land=landingFor(it.x,it.y)
  it.shadow.setAttribute('cx',it.x);it.shadow.setAttribute('cy',land.y+1);it.shadow.setAttribute('opacity',.6)
  it.root.setAttribute('transform',`translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) rotate(${it.rot.toFixed(1)}) scale(1.12)`)
  it.depth=1e5+1;return
 }
 if(it.state==='fall'){
  it.vy+=2200*dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.vx*=1-dt*1.5
  it.rot+=it.vr*dt
  // поверхность могла смениться при сносе по x
  if(it.y>=it.land.y){
   if(it.vy>420){it.vy=-it.vy*.32;it.y=it.land.y;it.vr*=-.5;Sound.soft()}
   else{it.y=it.land.y;it.state='rest';it.vx=0;it.vy=0;it.rot=0;it.depth=it.land.depth;saveSoon()}
  }
  if(it.x<10||it.x>G.scene.w-10){it.vx=-it.vx;it.x=clamp(it.x,10,G.scene.w-10)}
  // снежок, брошенный с размаху, попадает в героиню
  if(it.type==='snowball'&&Math.abs(it.vx)>120&&!it.hitDone){const c=charAt(it.x,it.y,it.from);if(c&&c.state!=='lie'){it.hitDone=true;window.lifeHit?.(c,it)}}
  it.depth=it.land.depth
 }
 it.root.setAttribute('transform',`translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) rotate(${it.rot.toFixed(1)})`)
 const sy=it.state==='fall'?it.land.y:it.y
 it.shadow.setAttribute('cx',it.x.toFixed(1));it.shadow.setAttribute('cy',(sy+1).toFixed(1));it.shadow.setAttribute('opacity',it.state==='fall'?.5:.8)
}
function sortDepth(){
 const list=[...G.ents.filter(e=>!(e.kind==='item'&&e.state==='inhand')),...G.occ].sort((a,b)=>a.depth-b.depth)
 const key=list.map(e=>e.id).join(',')
 if(key===G.order)return
 G.order=key
 for(const e of list)L.ents.append(e.el)
}
let lastT=0
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-lastT)/1000||0);lastT=now
 if(G.paused||!G.scene)return
 G.t+=dt
 // камера: инерция, следование, прокрутка у края
 const cam=G.cam
 if(G.drag&&G.drag.ent&&G.drag.moved){
  const r=svg.getBoundingClientRect(),edge=Math.min(70,r.width*.09),cx=G.drag.cx
  const k=clamp((cx-(r.right-edge))/edge,0,1)-clamp((r.left+edge-cx)/edge,0,1)
  if(k){cam.x+=k*560*dt;cam.follow=null;applyCamera();const p=worldPoint(G.drag.cx,G.drag.cy);moveGrab(p)}
 }else if(!G.drag||!G.drag.pan){
  if(Math.abs(cam.vx)>5){cam.x-=cam.vx*dt;cam.vx*=Math.pow(.04,dt);cam.follow=null}
  else if(cam.follow!=null){cam.x=lerp(cam.x,cam.follow,Math.min(1,dt*4));if(Math.abs(cam.x-cam.follow)<1)cam.follow=null}
 }
 applyCamera()
 for(const e of G.ents)e.kind==='char'?updateChar(e,dt):updateItem(e,dt)
 if(G.drag&&G.drag.ent)G.drag.ent.grab.vx*=Math.pow(.02,dt)
 sortDepth();stepFx(dt)
 window.lifeTick?.(dt)
 if(G.scene.snow&&Math.random()<dt*9)particle(FLAKE,cam.x+rnd(0,cam.w),cam.y-10,{vx:rnd(-20,10),vy:rnd(30,70),grav:0,life:rnd(5,8),vr:0,s:rnd(.5,1.2),fade:false})
 for(const p of fx)if(p.g2===0&&!p.follow&&p.y>cam.y+cam.h+20)p.t=p.life
}

// ---------- Действия персонажей ----------
function walkTo(c,x,y){
 const f=G.scene.floor
 if(c.state==='sit'||c.state==='lie'||c.state==='skate')standUp(c)
 const tx=clamp(x,f.x0,f.x1)
 c.target={x:tx,y:c.resident?.behind?clamp(y,f.y0,f.y1):pushFront(tx,clamp(y,f.y0,f.y1))};c.state='walk'
}
function standUp(c){
 if(c.blanket){c.blanket.remove();c.blanket=null}
 const st=c.seat;c.seat=null
 if(!st){c.state='stand';return}
 c.state='fall';c.vy=-200;c.land=clamp((st.kind==='lie'?G.scene.floor.y0+30:st.y+60),G.scene.floor.y0,G.scene.floor.y1)
 if(st.kind==='lie'){c.x=st.x+140;c.y=st.y}
 else{c.x=st.x;c.y=st.fy??st.y}
 c.theta=0;c.omega=0
}
function seatTaken(st,except){return chars().some(c=>c!==except&&c.seat===st)}
function trySeat(c,fx,fy){
 for(const st of G.scene.seats){
  if(seatTaken(st,c))continue
  const d=Math.hypot(fx-st.x-(st.kind==='lie'?90:0),fy-st.y)
  if(d>st.r)continue
  if(st.kind==='sit'&&c.p.age<2)continue
  c.seat=st;c.theta=0;c.omega=0
  if(st.kind==='sit'){st.fy=st.y+34*c.s-34;c.state='sit';c.x=st.x;c.y=st.fy;c.facing=1;Sound.soft();c.setExpr('happy',1);burst('puff',st.x,st.y,3)}
  if(st.kind==='lie'){c.state='lie';c.x=st.x;c.y=st.y;Sound.soft();toast('Сладких снов! Коснись, чтобы разбудить')}
  if(st.kind==='slide'){c.state='slide';c.slideT=0;Sound.whee();c.setExpr('happy',2)}
  if(st.kind==='skate'){c.state='skate';c.skateT=Math.atan2((fy-st.cy)/st.ry,(fx-st.cx)/st.rx);Sound.whee();c.setExpr('happy',2)}
  if(c.idx>=0)saveSoon()
  return true
 }
 return false
}
function tapChar(c){
 Sound.init()
 if(window.lifeTap?.(c))return
 if(c.state==='lie'){standUp(c);c.setExpr('surprise',.8);bubble(c,'wow');return}
 if(c.holding&&ITEMS[c.holding.type].food&&!c.eating){c.eating={item:c.holding,t:0,next:.35};return}
 if(c.state==='stand'||c.state==='walk'){c.hopV=520;c.hop=.1;Sound.giggle();const r=Math.random();c.setExpr(r<.3?'wave':'happy',1.2);bubble(c,['heart','star','note','hi'][Math.random()*4|0])}
 else{c.setExpr('wave',1.2);bubble(c,'hi')}
 if(c.idx>=0){G.active=c.idx;state.who=c.idx;updatePeopleBar()}
}
function feed(c,it){
 if(c.holding&&c.holding!==it)c.drop()
 c.give(it,true);c.eating={item:it,t:0,next:.3};c.setExpr('eat',.4)
}

// ---------- Ввод ----------
function moveGrab(p){
 const d=G.drag,e=d.ent,g=e.grab,now=performance.now()
 const dtm=Math.max(1,now-d.lastMove)/1000
 const vx=(p.x-g.fx)/dtm
 g.vx=lerp(g.vx,vx,.35);d.lastMove=now
 g.fx=clamp(p.x,10,G.scene.w-10);g.fy=clamp(p.y,G.cam.y+20,620)
}
function startGrab(e,p){
 Sound.init();Sound.pick()
 const d=G.drag;d.ent=e
 if(e.kind==='char'){
  if(e.state==='sit'||e.state==='lie'||e.state==='skate'){e.seat=null}
  if(e.blanket){e.blanket.remove();e.blanket=null}
  if(e.eating)e.eating=null
  const h=e.height
  let gx,gy
  if(e.state==='lie'){gx=0;gy=-h*.82}
  else{gx=clamp(p.x-e.x,-30*e.s,30*e.s);gy=clamp(p.y-e.y,-h*.92,-h*.5)}
  e.state='held';e.target=null;e.plan=null;e.grab={fx:p.x,fy:p.y,gx,gy,vx:0}
  e.theta=0;e.omega=0;e.setExpr(Math.random()<.5?'lift':'happy',99)
  if(e.idx>=0){G.active=e.idx;state.who=e.idx;updatePeopleBar()}
 }else{
  if(e.owner){const o=e.owner;o.holding=null;o.eating=null;e.owner=null;L.ents.append(e.el);e.shadow.style.display=''}
  e.state='held';e.grab={fx:p.x,fy:p.y,vx:0};e.rot=0;e.vr=0
 }
 G.order=''
}
function releaseGrab(){
 const d=G.drag,e=d.ent
 if(e.kind==='char'){
  e.expr='';e.exprUntil=0
  const g=e.grab,fx=g.fx-g.gx,fy=g.fy-g.gy;e.x=fx;e.y=fy
  // дверь на улице: персонаж уходит в дом вместе со всеми
  if(G.id==='town'&&e.idx>=0){
   const door=SCENES.town.hotspots.find(h=>h.act.startsWith('go:')&&g.fx>h.x-20&&g.fx<h.x+h.w+20&&g.fy>h.y-20&&g.fy<h.y+h.h+30)
   if(door){e.state='stand';e.y=SCENES.town.floor.y0;go(door.act.slice(3));return}
  }
  if(window.lifeRelease?.(e,fx,fy))return
  if(trySeat(e,fx,fy))return
  // упасть: если отпущен над полом — короткое падение
  e.state='fall';e.vy=Math.min(0,(d.vy||0)*.2)
  e.land=landingFor(fx,fy,false).y
  e.x=fx
  e.facing=e.grab.vx<-40?-1:e.grab.vx>40?1:e.facing
 }else{
  const it=e;it.x=it.grab.fx;it.y=it.grab.fy+16;const x=it.x,y=it.y
  // отдать персонажу: еда у лица — съесть, остальное — в руку
  const c=charAt(x,y-10,null)
  if(c&&c.state!=='lie'){
   const head=headPoint(c)
   if(ITEMS[it.type].food&&Math.abs(y-head.y)<c.height*.45)feed(c,it)
   else c.give(it)
   saveSoon();return
  }
  it.state='fall';it.vx=clamp(it.grab.vx*.25,-500,500);it.vy=-60;it.vr=it.vx*.6
  it.land=landingFor(x,y)
 }
}
svg.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||G.drag)return
 Sound.init()
 const p=worldPoint(e.clientX,e.clientY)
 const hit=e.target.closest?.('[data-id]')
 let ent=hit?G.ents.find(x=>String(x.id)===hit.dataset.id):null
 // маленькие предметы важнее персонажа, который стоит перед ними
 const near=items().filter(it=>it.state!=='inhand'&&Math.abs(p.x-it.x)<ITEMS[it.type].w/2+12&&p.y>it.y-ITEMS[it.type].h-14&&p.y<it.y+12).sort((a,b)=>b.depth-a.depth)[0]
 if(near&&(!ent||ent.kind==='char'))ent=near
 G.drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,cx:e.clientX,cy:e.clientY,ent:null,cand:ent,moved:false,pan:false,camX:G.cam.x,lastMove:performance.now(),hist:[[performance.now(),e.clientX]],p0:p}
 G.cam.vx=0;G.cam.follow=null
 try{svg.setPointerCapture(e.pointerId)}catch{}
})
svg.addEventListener('pointermove',e=>{
 const d=G.drag;if(!d||d.id!==e.pointerId)return
 d.cx=e.clientX;d.cy=e.clientY
 if(!d.moved){
  if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<(e.pointerType==='touch'?13:7))return
  d.moved=true
  if(d.cand&&d.cand.kind){startGrab(d.cand,worldPoint(e.clientX,e.clientY));svg.classList.add('grabbing')}
  else d.pan=true
 }
 if(d.ent)moveGrab(worldPoint(e.clientX,e.clientY))
 else if(d.pan){
  const scale=G.cam.w/svg.getBoundingClientRect().width
  G.cam.x=d.camX-(e.clientX-d.x0)*scale;applyCamera()
  const now=performance.now();d.hist.push([now,e.clientX]);while(d.hist.length>5)d.hist.shift()
 }
})
function endPointer(e,cancel){
 const d=G.drag;if(!d||d.id!==e.pointerId)return
 G.drag=null;svg.classList.remove('grabbing')
 if(d.ent){releaseGrab.call(null,(G.drag=d,d));G.drag=null;G.order='';return}
 if(d.pan){
  const h=d.hist,a=h[0],b=h[h.length-1],dtm=(b[0]-a[0])/1000
  if(dtm>0&&performance.now()-b[0]<80){G.cam.vx=(b[1]-a[1])/dtm*(G.cam.w/svg.getBoundingClientRect().width)}
  return
 }
 if(cancel)return
 // касание
 const p=worldPoint(e.clientX,e.clientY)
 if(d.cand&&d.cand.kind==='char')return tapChar(d.cand)
 if(d.cand&&d.cand.kind==='item'){const it=d.cand;if(it.owner)return tapChar(it.owner);it.state='fall';it.vy=-380;it.vr=rnd(-200,200);it.land={y:it.y,depth:it.depth};Sound.pop();return}
 if(window.lifeTapPoint?.(p))return
 const hs=G.scene.hotspots.find(h=>p.x>h.x&&p.x<h.x+h.w&&p.y>h.y&&p.y<h.y+h.h)
 if(hs)return hotspot(hs,p)
 const f=G.scene.floor
 if(p.y>f.y0-30){const c=activeChar();if(c){walkTo(c,p.x,p.y);burst('puff',clamp(p.x,f.x0,f.x1),clamp(p.y,f.y0,f.y1),2)}}
}
svg.addEventListener('pointerup',e=>endPointer(e,false))
svg.addEventListener('pointercancel',e=>endPointer(e,true))
function activeChar(){return chars().find(c=>c.idx===G.active)||chars().find(c=>c.idx>=0)}
