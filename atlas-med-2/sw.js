// Atlas Med 2: funcionamiento sin internet. La versión cambia en cada publicación.
const V='atlasmed-202612021307', FONTS='atlasmed-fuentes-1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icons/icon-192.png'])).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('atlasmed-')&&k!==V&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return; const url=new URL(req.url);
  if(url.origin===location.origin){
    if(url.pathname.includes('/clasico/')) return;
    if(req.mode==='navigate'||/\/(index\.html)?$/.test(url.pathname)||url.pathname.endsWith('firebase-config.js')){
      e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(req,cp));return r;}).catch(()=>caches.match(req).then(r=>r||caches.match('index.html'))));return;}
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp));}return r;})));return;}
  if(/fonts\.(googleapis|gstatic)\.com/.test(url.hostname)){
    e.respondWith(caches.open(FONTS).then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);c.put(req,r.clone());return r;}));}
});
