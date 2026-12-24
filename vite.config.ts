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
      writeFileSync(join(dir, 'sw.js'), `const V='hmp-${v}',FILES=${JSON.stringify(['./', ...files])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hmp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok&&!/phone\\.html/.test(r.url)){const c=r.clone();caches.open(V).then(x=>x.put('./',c))}return r}).catch(()=>caches.match('./')));return}
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
`);
      writeFileSync(join(dir, '.nojekyll'), '');
    }
  };
}
export default defineConfig({ base: './', plugins: [preact(), offline()], build: { target: 'es2022', assetsInlineLimit: 0 }, test: { testTimeout: 20000, hookTimeout: 20000 } } as any);
