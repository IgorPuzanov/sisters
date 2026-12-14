// Офлайн-кеш. Регистрируется только на https-сайте.
const prefix='chat-igra-',cacheName=prefix+'0.8.1b'
const files=['./','index.html','css/game.css','js/art.js','js/items.js','js/scenes.js','js/engine.js','js/main.js','js/tests.js','img/felt.png','img/knit.png','img/town.png','img/rooms.png','img/items/cake.png','img/items/cocoa.png','img/items/cupcake.png','img/items/cupcake_white.png','img/items/cushion.png','img/items/flowers.png','img/items/gift_lilac.png','img/items/gift_red.png','img/items/house.png','img/items/lantern.png','img/items/roll.png','img/items/snowball.png','img/items/tart.png','img/items/tree.png','img/icon-192.png','img/icon-512.png','manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))})
