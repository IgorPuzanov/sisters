// Чат Игра · «Что нового» и список проверки прямо в игре.
// Отметки хранятся в браузере (ключ chat-igra-tests). Отчёт уходит в файл на компьютере,
// если игра открыта через «Запустить игру», иначе его можно скопировать или переслать.
'use strict'
const NEWS={
 '0.9.2':['Новые вязаные предметы: бутылочка, подгузник и кофе с пенкой','«Покормить» младшую — она пьёт из бутылочки','«Переодеть» — над младшей появляется подгузник, его видно в руках, потом — облачко и чистота','Подгузник можно и перетащить младшей самому','У Лизы в меню появился кофе'],
 '0.9.1':['Если вести героиню пальцем по земле, она шагает; в воздухе висит спокойно, руки приподняты','Внизу кнопки заботы: Покормить, Спать, Переодеть, Обнять, Играть','Игры с младшей: прятки в каждом месте, догонялки, щекотка, подбросить, снежки, танцы','Кафе: нажмите на Лизу — она приготовит какао, кекс, торт…','Сидя за столиком, героиня сама съест угощение рядом','Опустите одну сестру на другую — они обнимутся','Героини больше не «обрезаются» за мебелью: встают перед ней','Цвет волос меняется целиком, включая чёлку'],
 '0.9.0':['При запуске выбираете: свободная игра или живой мир','Живой мир: сестрёнки хотят есть, спать, играть и обниматься; часы и дни','Младшая может заплакать — коснитесь её, облачко подскажет почему','Мама и папа: позвать по телефону, отдать им младшую и позвать её обратно','Прятки: младшая прячется под ёлкой, за находку монеты (один раз)','Сестрёнки сами занимаются делами, пока вы играете другой'],
 '0.8.3':['Игра весит в 7 раз меньше: быстрее открывается и ставится на слабых телефонах','Подсказки по установке для разных браузеров: Chrome, Samsung, Яндекс, Xiaomi и других'],
 '0.8.2':['Новый значок: две сестрёнки','Игру можно установить на главный экран: шестерёнка → «Установить игру»','Игра запускается быстрее и меньше расходует интернет'],
 '0.8.1':['Карта снова переносит по местам','Ноги больше не «разрезаются», руки не отрываются от плеч','В руке героиня перебирает ногами, будто бежит, и машет руками','Ходьба с подъёмом колен, плавные движения без рывков','Предметы вырезаны из тех же рисунков, что и мир','Откушенный кусочек виден, когда героиня ест','Список проверки в настройках'],
 '0.8':['Новое название — Sisters','Героинь можно брать пальцем, они падают и пружинят','Стул, кровать, горка, каток, еда, вещи в руках','Жители, домик соседки, карта, гостья по телефону'],
}
const TESTS={'0.8.1':[
 {id:'map',t:'Карта',d:'Нажмите «Карта», потом «Кафе». Героини оказались в кафе.'},
 {id:'hold',t:'Перенос героини',d:'Возьмите героиню пальцем и подвигайте. Ноги перебирают, руки машут, ничего не отрывается.'},
 {id:'walk',t:'Ходьба',d:'Нажмите на пол. Героиня идёт, ноги целые, без разрезов.'},
 {id:'fall',t:'Падение',d:'Отпустите героиню высоко. Она падает и мягко пружинит.'},
 {id:'chair',t:'Стул',d:'В кафе перенесите героиню на стул. Она садится.',go:'cafe'},
 {id:'bed',t:'Кровать',d:'В детской отпустите героиню над кроватью. Она спит под одеялом. Коснитесь — просыпается.',go:'home'},
 {id:'eat',t:'Еда',d:'В кафе поднесите кекс или какао ко рту героини. Она ест, виден откус.',go:'cafe'},
 {id:'look',t:'Вид предметов',d:'Кружка, кексы, подарки, домик выглядят как часть мира, а не чужие картинки.'},
 {id:'hand',t:'Вещь в руке',d:'Поднесите подушку или фонарик к героине. Она держит вещь в руке и носит с собой.',go:'home'},
 {id:'slide',t:'Горка и каток',d:'На улице отпустите героиню на верх горки и на лёд.',go:'town'},
 {id:'door',t:'Дверь',d:'На улице перенесите героиню к двери кафе. Все заходят внутрь.',go:'town'},
 {id:'dress',t:'Гардероб',d:'Переоденьте героиню, смените цвет волос.'},
 {id:'guest',t:'Гостья',d:'Телефон → «Позвать гостью». Она приходит, её можно таскать.'},
 {id:'save',t:'Сохранение',d:'Закройте игру и откройте снова. Вещи и героини на своих местах.'},
 {id:'phone',t:'Телефон',d:'Игра удобна на телефоне: кнопки нажимаются, ничего не мешает.'},
]}
TESTS['0.9.0']=[
 {id:'mode',t:'Выбор режима',d:'При запуске появилось «Как играем сегодня?». Выбрали — игра началась. В шестерёнке режим меняется.'},
 {id:'cry',t:'Плач и подсказка',d:'В живом мире подождите или не кормите младшую. Она плачет; коснитесь — облачко и подсказка, что нужно.'},
 {id:'feedcry',t:'Успокоить',d:'Сделайте то, что подсказано: еда ко рту, кровать, игрушка в руку или подержать на руках. Плач прекращается.'},
 {id:'diaper',t:'Подгузник',d:'Если подсказка 🧷 — уложите младшую на кровать в детской и нажмите «Переодеть».',go:'home'},
 {id:'parents',t:'Мама и папа',d:'Телефон → «Позвать маму» / «Позвать папу». Они приходят, их можно таскать.'},
 {id:'handoff',t:'Отдать младшую',d:'Перенесите младшую к маме или папе (или Телефон → «Отдать младшую родителям»). Её уносят.'},
 {id:'back',t:'Позвать сестрёнку',d:'Телефон → «Позвать сестрёнку». Она приходит туда, где вы сейчас.'},
 {id:'hide',t:'Прятки под ёлкой',d:'Телефон → «Поиграть в прятки» на улице. Нажмите на ёлку — нашли! Монеты только за первый раз.',go:'town'},
 {id:'auto',t:'Сами по себе',d:'Выберите одну сестру. Вторая сама гуляет, ест, обнимает сестру, младшая приносит ей вещи.'},
 {id:'pause',t:'Без штрафа',d:'Закройте игру надолго и откройте. Сестрёнки не голоднее, чем были, время не ушло вперёд.'},
 {id:'free',t:'Свободная игра',d:'В свободном режиме никто не плачет и не хочет есть.'},
 ...TESTS['0.8.1']]
TESTS['0.9.1']=[
 {id:'walkheld',t:'Ведём по земле',d:'Возьмите героиню и ведите низко по полу. Ноги шагают, она стоит прямо.'},
 {id:'hang',t:'В воздухе',d:'Поднимите высоко. Ноги висят вместе и не болтаются, руки чуть приподняты.'},
 {id:'carebar',t:'Кнопки заботы',d:'Внизу: Покормить, Спать, Переодеть (у младшей), Обнять, Играть. Каждая что-то делает.'},
 {id:'games',t:'Игры',d:'Играть → Прятки, Догонялки, Щекотка, Подбросить, Танцы; на улице — Снежки.'},
 {id:'hideall',t:'Прятки везде',d:'В детской, кафе и на улице младшая прячется в разных местах; мелькает бантик-подсказка.'},
 {id:'order',t:'Заказ в кафе',d:'Нажмите на Лизу за стойкой, выберите угощение. Оно появляется на стойке.',go:'cafe'},
 {id:'table',t:'За столиком',d:'Посадите героиню на стул у столика, рядом угощение. Она съест его сама.',go:'cafe'},
 {id:'hugdrop',t:'Обнимашки',d:'Опустите одну сестру прямо на другую. Они обнимаются.'},
 {id:'front',t:'Не обрезает',d:'Поставьте героиню у витрины или кровати. Она встаёт перед мебелью и видна целиком.'},
 {id:'hair',t:'Цвет волос',d:'Гардероб → Цвет волос: белый, рыжий, розовый. Чёлка того же цвета, без пятен.'},
 ...TESTS['0.9.0']]
TESTS['0.9.2']=[
 {id:'bottle',t:'Бутылочка',d:'Живой мир → выберите младшую → «Покормить». В руках у неё вязаная бутылочка, она пьёт (без крошек).'},
 {id:'diaper',t:'Подгузник',d:'Младшая → «Переодеть». Подгузник появляется над ней, опускается в руки, потом облачко.'},
 {id:'diaperdrag',t:'Подгузник руками',d:'Перетащите лежащий подгузник прямо к младшей — она переодевается.'},
 {id:'coffee',t:'Кофе у Лизы',d:'Кафе → нажмите на Лизу → «Кофе с пенкой». Кружка с сердечком появляется на стойке.',go:'cafe'},
 ...TESTS['0.9.1']]
TESTS['0.8.3']=TESTS['0.8.2']=[
 {id:'install',t:'Установка',d:'Шестерёнка → «Установить игру». Игра появилась на главном экране и открывается оттуда без адресной строки.'},
 {id:'icon',t:'Значок',d:'На главном экране значок с двумя сестрёнками, его легко узнать.'},
 ...TESTS['0.8.1']]
const QA_KEY='chat-igra-tests'
let qa={};try{qa=JSON.parse(localStorage.getItem(QA_KEY))||{}}catch{}
const qaSave=()=>{try{localStorage.setItem(QA_KEY,JSON.stringify(qa))}catch{}}
const qaFor=v=>qa[v]=qa[v]||{marks:{},other:''}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])

function openNews(first){
 const box=$('#qa');box.hidden=false;G.paused=true
 const list=Object.entries(NEWS).map(([v,l],i)=>`<h3>${i?'Версия '+v:'Что нового в '+v}</h3><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')
 box.innerHTML=`<div class="qacard"><div class="phead"><b>${first?'Обновление!':'Настройки'}</b><button class="x" data-qa="close">✕</button></div>
 ${first?'':`<div class="grid three"><button data-qa="mode"><span class="big">${life.mode==='free'?'🎈':'🏡'}</span>${life.mode==='free'?'Свободная игра':'Живой мир'}</button><button data-qa="tests"><span class="big">✅</span>Проверка версии</button><button data-qa="install"><span class="big">📲</span>${installed()?'Игра установлена':'Установить игру'}</button><button data-qa="sound"><span class="big">${Sound.on?'🔊':'🔇'}</span>${Sound.on?'Звук включён':'Звук выключен'}</button></div>`}
 <div class="news">${list}</div>
 ${first?'<div class="grid two"><button data-qa="tests" class="main"><span class="big">✅</span>Проверить, что работает</button><button data-qa="close"><span class="big">▶</span>Играть</button></div>':`<button class="danger" data-qa="reset">Начать игру заново</button>`}</div>`
}
function openTests(){
 const v=VERSION,box=$('#qa'),r=qaFor(v),tests=TESTS[v]||[]
 box.hidden=false;G.paused=true
 const done=tests.filter(t=>r.marks[t.id]?.ok!==undefined).length
 box.innerHTML=`<div class="qacard"><div class="phead"><b>Проверка ${v} · ${done}/${tests.length}</b><button class="x" data-qa="close">✕</button></div>
 <p class="hint">Попробуйте каждый пункт и отметьте: работает или нет. Если что-то не так, напишите пару слов. Кнопка «Попробовать» откроет нужное место.</p>
 ${tests.map((t,i)=>{const m=r.marks[t.id]||{};return `<div class="qa ${m.ok===true?'yes':m.ok===false?'no':''}" data-id="${t.id}">
  <div class="qtop"><b>${i+1}. ${esc(t.t)}</b><span class="qbtn"><button data-qa="ok" class="${m.ok===true?'on':''}">✓ Работает</button><button data-qa="bad" class="${m.ok===false?'on':''}">✗ Не работает</button></span></div>
  <div class="qd">${esc(t.d)} <button class="try" data-qa="try">Попробовать</button></div>
  <textarea placeholder="Комментарий: что не так?" rows="${m.note?2:1}">${esc(m.note||'')}</textarea></div>`}).join('')}
 <div class="qa"><b>Другое</b><textarea placeholder="Что ещё заметили? Идеи, пожелания…" rows="3" data-other>${esc(r.other||'')}</textarea></div>
 <div class="grid two"><button data-qa="send" class="main"><span class="big">📨</span>Отправить отчёт</button><button data-qa="copy"><span class="big">📋</span>Скопировать текст</button></div>
 <p class="hint" id="qamsg"></p></div>`
}
function qaReport(){
 const v=VERSION,r=qaFor(v),tests=TESTS[v]||[]
 const ok=tests.filter(t=>r.marks[t.id]?.ok===true).length,bad=tests.filter(t=>r.marks[t.id]?.ok===false).length
 let s=`# Проверка Sisters ${v}\n\nДата: ${new Date().toLocaleString('ru-RU')}\nУстройство: ${navigator.userAgent}\nЭкран: ${innerWidth}×${innerHeight}\n${deviceInfo()}\n\nРаботает: ${ok} · Не работает: ${bad} · Не проверено: ${tests.length-ok-bad}\n\n`
 for(const t of tests){const m=r.marks[t.id]||{};s+=`- ${m.ok===true?'✅':m.ok===false?'❌':'⬜'} ${t.t}${m.note?' — '+m.note.replace(/\n/g,' '):''}\n`}
 if(r.other)s+=`\n## Другое\n\n${r.other}\n`
 return s
}
$('#qa').addEventListener('input',e=>{
 const ta=e.target;if(ta.tagName!=='TEXTAREA')return
 const r=qaFor(VERSION)
 if(ta.hasAttribute('data-other'))r.other=ta.value
 else{const id=ta.closest('.qa').dataset.id;(r.marks[id]=r.marks[id]||{}).note=ta.value}
 qaSave()
})
$('#qa').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 const a=b.dataset.qa,row=b.closest('.qa'),r=qaFor(VERSION)
 if(a==='info'){a2copy(deviceInfo(),{set textContent(t){toast(t)}});return}
 if(a==='back'){openNews(false);return}
 if(a==='close'){$('#qa').hidden=true;G.paused=false;state.seenVersion=VERSION;save();return}
 if(a==='tests'){state.seenVersion=VERSION;save();openTests();return}
 if(a==='mode'){chooseMode(()=>{});return}
 if(a==='install'){installGame();return}
 if(a==='sound'){$('[data-ui=sound]').click();openNews(false);return}
 if(a==='reset'){if(confirm('Начать игру заново? Наряды, монеты и вещи вернутся к началу.')){localStorage.removeItem(SAVE_KEY);location.reload()}return}
 if(a==='ok'||a==='bad'){
  const id=row.dataset.id,m=r.marks[id]=r.marks[id]||{}
  m.ok=(a==='ok'&&m.ok!==true)?true:(a==='bad'&&m.ok!==false)?false:undefined
  m.at=Date.now();qaSave();const sc=$('#qa').scrollTop;openTests();$('#qa').scrollTop=sc
  if(m.ok===false)setTimeout(()=>$('#qa').querySelector(`.qa[data-id="${id}"] textarea`)?.focus(),50)
  return}
 if(a==='try'){const t=TESTS[VERSION].find(t=>t.id===row.dataset.id);$('#qa').hidden=true;G.paused=false;if(t.go&&t.go!==G.id)go(t.go);toast(t.d);return}
 const msg=$('#qamsg'),text=qaReport()
 if(a==='send'){
  msg.textContent='Отправляю…'
  try{const res=await fetch('__report',{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:text});if(!res.ok)throw 0;msg.textContent='Готово! Отчёт сохранён на компьютере. Напишите в чат: «прочитай отчёт проверки».';return}
  catch{}
  if(navigator.share){try{await navigator.share({title:'Проверка Sisters',text});msg.textContent='Отчёт отправлен.';return}catch{}}
  a2copy(text,msg);return}
 if(a==='copy')a2copy(text,msg)
})
async function a2copy(text,msg){
 try{await navigator.clipboard.writeText(text);msg.textContent='Текст скопирован. Вставьте его в чат.'}
 catch{const ta=document.createElement('textarea');ta.value=text;document.body.append(ta);ta.select();try{document.execCommand('copy');msg.textContent='Текст скопирован. Вставьте его в чат.'}catch{msg.textContent='Не получилось скопировать.'}ta.remove()}
}
window.afterStart=()=>{if(state.seenVersion!==VERSION)setTimeout(()=>openNews(true),700)}

// Установка на главный экран
let installEvt=null
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e})
addEventListener('appinstalled',()=>{installEvt=null;toast('Игра установлена на главный экран')})
function installed(){return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone===true}
function browserName(){
 const u=navigator.userAgent
 if(/YaBrowser|YaSearchBrowser/.test(u))return 'yandex'
 if(/SamsungBrowser/.test(u))return 'samsung'
 if(/MiuiBrowser|XiaoMi/.test(u))return 'mi'
 if(/OPR\/|Opera/.test(u))return 'opera'
 if(/Firefox|FxiOS/.test(u))return 'firefox'
 if(/HuaweiBrowser|HONOR/.test(u))return 'huawei'
 if(/Chrome\//.test(u))return 'chrome'
 return 'other'
}
function deviceInfo(){
 const c=(navigator.userAgent.match(/Chrome\/(\d+)/)||[])[1]
 return `Браузер: ${browserName()}${c?' (Chrome '+c+')':''} · Память: ${navigator.deviceMemory?navigator.deviceMemory+' ГБ':'неизвестно'} · Офлайн-режим: ${navigator.serviceWorker?.controller?'включён':'не включён'} · Окно установки: ${installEvt?'есть':'нет'} · Установлена: ${installed()?'да':'нет'}`
}
const STEPS={
 chrome:['Нажмите меню <b>⋮</b> справа вверху.','Выберите «<b>Установить приложение</b>» или «<b>Добавить на главный экран</b>».','Подтвердите «Установить» или «Добавить».'],
 samsung:['Нажмите меню <b>≡</b> внизу справа.','Выберите «<b>Добавить страницу на</b>» → «<b>Главный экран</b>».'],
 yandex:['Нажмите меню <b>⋮</b> (три точки) рядом с адресной строкой.','Выберите «<b>Добавить ярлык</b>» или «<b>На главный экран</b>».'],
 mi:['Нажмите меню внизу справа.','Выберите «<b>Добавить в</b>» → «<b>Главный экран</b>».','Если такого пункта нет — откройте ссылку в Chrome.'],
 opera:['Нажмите меню <b>⋮</b> справа вверху.','Выберите «<b>Главный экран</b>» или «<b>Добавить на…</b>» → «Главный экран».'],
 firefox:['Нажмите меню <b>⋮</b>.','Выберите «<b>Установить</b>» или «<b>Добавить на домашний экран</b>».'],
 huawei:['Нажмите меню внизу.','Выберите «<b>Добавить на рабочий экран</b>».','Если такого пункта нет — откройте ссылку в Chrome.'],
 other:['Откройте меню браузера (три точки или полоски).','Найдите «<b>Добавить на главный экран</b>» или «<b>Установить</b>».','Если такого пункта нет — откройте ссылку в Chrome.'],
}
async function installGame(){
 if(installed()){toast('Игра уже установлена и открыта с главного экрана');return}
 if(installEvt){installEvt.prompt();const r=await installEvt.userChoice.catch(()=>({}));installEvt=null;if(r.outcome==='accepted')$('#qa').hidden=true,G.paused=false;return}
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const http=location.protocol!=='https:'
 const box=$('#qa')
 box.innerHTML=`<div class="qacard"><div class="phead"><b>Установить игру</b><button class="x" data-qa="close">✕</button></div><div class="news">${
  http?'<p>Установить можно только игру из интернета. Откройте на телефоне ссылку <b>igorpuzanov.github.io/sisters</b> и нажмите здесь ещё раз.</p>':
  ios?'<ol><li>Откройте игру в <b>Safari</b> (в других браузерах на iPhone установка не работает).</li><li>Нажмите кнопку «Поделиться» — квадрат со стрелкой вверх внизу экрана.</li><li>Выберите «На экран „Домой“» и нажмите «Добавить».</li></ol>':
  `<ol>${STEPS[browserName()].map(x=>'<li>'+x+'</li>').join('')}</ol>
  <p class="hint">Если ничего не помогает: на слабых телефонах установка иногда не появляется сразу. Поиграйте пару минут, закройте вкладку, откройте ссылку снова и попробуйте ещё раз. Если всё равно нет — нажмите «Скопировать сведения» и пришлите их в чат.</p>
  <p class="hint">${deviceInfo()}</p>
  <button data-qa="info">📋 Скопировать сведения</button>`
 }</div><button data-qa="back">← Назад</button></div>`
}
