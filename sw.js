// Cache only the app shell; the cross-origin trend feed is always network-only.
const CACHE_NAME='trendscope-shell-v3';
const APP_SHELL=['./','./index.html','./styles.css','./manifest.json','./assets/icon.svg','./src/app.mjs','./src/core.mjs','./src/import.mjs','./examples/topics.csv'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(APP_SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('trendscope-shell-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));
    return;
  }
  if(APP_SHELL.some(path=>new URL(path,self.registration.scope).href===url.href)){
    event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
  }
});
