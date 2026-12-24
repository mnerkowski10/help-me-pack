import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Writes the offline worker with the exact files of this build. */
function offline(): Plugin {
  let dir = 'dist';
  return {
    name: 'offline', apply: 'build', configResolved(c) { dir = c.build.outDir; },
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
      const files = walk(dir).map(f => relative(dir, f)).filter(f => !/^(sw\.js|robots\.txt|phone\.html|404\.html|\.nojekyll)$|\.woff$/.test(f)).sort();
      const v = createHash('sha256').update(files.map(f => readFileSync(join(dir, f)).toString('base64')).join('')).digest('hex').slice(0, 12);
      // A page opened with ?offline gets only what is saved on the device, so offline use can be checked on the real page.
      writeFileSync(join(dir, 'sw.js'), `const V='hmp-${v}',FILES=${JSON.stringify(['./', ...files])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hmp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
const saved=()=>caches.match('./'),off=/[?&]offline/;
if(e.request.mode==='navigate'){if(off.test(u.search)&&!/phone\\.html/.test(u.pathname)){e.respondWith(saved());return}
const net=fetch(e.request.url,{cache:'no-cache'});net.catch(()=>0);
e.respondWith(/phone\\.html/.test(u.pathname)?net:Promise.race([net,new Promise(r=>setTimeout(r,3000))]).then(r=>r&&r.ok?r:saved().then(x=>x||net)).catch(()=>saved().then(x=>x||Response.error())));return}
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(async r=>{if(r)return r;const c=e.clientId&&await clients.get(e.clientId);return c&&off.test(new URL(c.url).search)?Response.error():fetch(e.request)}))});
`);
      writeFileSync(join(dir, '.nojekyll'), '');
    }
  };
}
export default defineConfig({ base: './', plugins: [preact(), offline()], build: { target: 'es2022', assetsInlineLimit: 0 }, test: { testTimeout: 20000, hookTimeout: 20000 } } as any);
