const CACHE='att-shell-v1-20',CDN='att-cdn-v1';
const SHELL=['./','./index.html','./app.js?v=16','./config.js?v=16','./manifest.webmanifest?v=14','./logo.jpg','./mark.png','./icon-v14-192.png','./icon-v14-512.png','./icon-v14-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==CDN).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const rq=e.request;if(rq.method!=='GET')return;const u=new URL(rq.url);
 if(u.origin===location.origin){
  if(rq.cache==='no-store'||u.searchParams.has('c'))return;
  e.respondWith((async()=>{const c=await caches.open(CACHE);const nav=rq.mode==='navigate';
   const hit=await c.match(rq,{ignoreSearch:nav})||(nav?await c.match('./index.html'):null);
   const net=fetch(rq,{cache:'no-store'}).then(r=>{if(r.ok)c.put(rq,r.clone());return r}).catch(()=>null);
   if(hit){e.waitUntil(net);return hit}
   const r=await net;return r||new Response('',{status:504})})());return}
 if(u.hostname==='cdn.jsdelivr.net'){
  e.respondWith((async()=>{const c=await caches.open(CDN);const hit=await c.match(rq);if(hit)return hit;
   try{const r=await fetch(rq);if(r.ok||r.type==='opaque')c.put(rq,r.clone());return r}catch(_){return hit||Response.error()}})())}});
