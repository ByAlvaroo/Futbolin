// Guarda la web para que se abra sin conexión; con conexión coge siempre la última versión.
const C = 'futbolin-4';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon.svg', 'app.js?v=4', 'foto.js?v=4', 'editar.js?v=4', 'nube.js?v=4'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('futbolin-') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), mia = u.origin === location.origin;
  if (e.request.method !== 'GET' || !(mia || /^(fonts\.googleapis|fonts\.gstatic|www\.gstatic)\.com$/.test(u.host))) return;
  e.respondWith((mia ? fetch(u, { cache: 'no-cache' }) : fetch(e.request)).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
