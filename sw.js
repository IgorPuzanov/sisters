// Офлайн-кеш. Регистрируется только на https-сайте.
// При установке берётся основа игры и сжатые картинки (около 1,5 МБ). Ошибка одного файла
// установку не срывает: недостающее докачается во время игры.
const prefix='chat-igra-',cacheName=prefix+'0.9.1'
const core=['./','index.html','css/game.css','js/art.js','js/items.js','js/scenes.js','js/engine.js','js/main.js','js/life.js','js/tests.js','manifest.webmanifest','img/icon-192.png','img/felt.webp','img/hairmask.webp','img/knit.webp','img/town.webp','img/rooms.webp']
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(cacheName).then(c=>Promise.all(core.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))))})
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 e.respondWith((async()=>{const c=await caches.open(cacheName)
  const hit=await c.match(e.request,{ignoreSearch:true})
  // Код и страница — сначала свежие из сети, картинки — из кеша
  if(hit&&/\.(png|webp)$/.test(u.pathname))return hit
  try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}
  catch(err){if(hit)return hit;if(e.request.mode==='navigate'){const i=await c.match('index.html');if(i)return i}throw err}
 })())})
