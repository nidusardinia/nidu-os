/* Nidu OS · service worker: apre l'app al volo anche con rete lenta.
   I DATI non passano da qui (vanno sempre a Supabase): si mette in memoria solo l'app.
   Strategia: rete prima, memoria come riserva → ogni aggiornamento arriva subito. */
const CACHE='nidu-os-v3';
const SHELL=['./','index.html','manifest.webmanifest','styles/premium.css','vendor/supabase-2.119.2.js','js/nidu-config.js','js/platform.js','js/util.js','js/config.js','js/store.js','js/domain.js','js/ui.js','js/views.js','js/panels.js','js/dialogs.js','js/shell.js','js/events.js','js/desktop.js','js/boot.js','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;   /* Supabase e font: mai in memoria */
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
