// Network-first with offline fallback: the site and its last data still open without a connection.
const V = 'hub-v12';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'favicon.svg', 'icons/icon-192.png'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok && !res.headers.get('Content-Disposition') && new URL(r.url).origin === location.origin) {
      const copy = res.clone(); caches.open(V).then(c => c.put(r, copy));
    }
    return res;
  }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
