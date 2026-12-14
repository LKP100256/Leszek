/* sw.js – najpierw sieć (telefon od razu dostaje nową wersję), bez sieci kopia z pamięci (działa offline na siłowni).
   shortcut: plik trafia do pamięci przy pierwszym użyciu online (np. model 3D), lista plików do wstępnego pobrania – gdy zabraknie offline. */
const CACHE = 'trening';
const OBCE = /^https:\/\/(fonts\.googleapis\.com\/|fonts\.gstatic\.com\/|cdn\.jsdelivr\.net\/npm\/three@)/; // v1.13: three.js dla animacji 3D też offline
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || (new URL(r.url).origin !== location.origin && !OBCE.test(r.url))) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const kopia = res.clone(); caches.open(CACHE).then(c => c.put(r, kopia)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
