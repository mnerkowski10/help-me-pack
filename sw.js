const V='hmp-3ab4417b6f4d',FILES=["./","assets/index-CTQq9E-c.css","assets/index-DAE-nCY6.js","assets/rubik-latin-400-normal-j0pmKyiQ.woff2","assets/rubik-latin-500-normal-1os41rQk.woff2","assets/rubik-latin-600-normal-7iWW07_k.woff2","assets/rubik-latin-700-normal-D-tMm-eS.woff2","assets/rubik-latin-ext-400-normal-BtzQ7olK.woff2","assets/rubik-latin-ext-500-normal-CKoAoPpD.woff2","assets/rubik-latin-ext-600-normal-DPvxRCiz.woff2","assets/rubik-latin-ext-700-normal-D5I4eEgK.woff2","icon-180.png","icon-192.png","icon-512.png","icon.svg","index.html","manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hmp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
const saved=()=>caches.match('./'),off=/[?&]offline/;
if(e.request.mode==='navigate'){if(off.test(u.search)&&!/phone\.html/.test(u.pathname)){e.respondWith(saved());return}
const net=fetch(e.request.url,{cache:'no-cache'});net.catch(()=>0);
e.respondWith(/phone\.html/.test(u.pathname)?net:Promise.race([net,new Promise(r=>setTimeout(r,3000))]).then(r=>r&&r.ok?r:saved().then(x=>x||net)).catch(()=>saved().then(x=>x||Response.error())));return}
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(async r=>{if(r)return r;const c=e.clientId&&await clients.get(e.clientId);return c&&off.test(new URL(c.url).search)?Response.error():fetch(e.request)}))});
