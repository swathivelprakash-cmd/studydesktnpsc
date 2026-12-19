const CACHE_VERSION='kalam-study-desk-v3';
const FILES=['./','index.html','manifest.json','icon-192.png','icon-512.png','privacy-policy.html','content.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE_VERSION).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE_VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 if(new URL(r.url).origin!==self.location.origin)return;
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(n=>{if(n&&n.ok){const c=n.clone();caches.open(CACHE_VERSION).then(ch=>ch.put(r,c))}return n}).catch(()=>r.mode==='navigate'?caches.match('index.html'):Response.error())))});
