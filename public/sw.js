// 讓 App 沒有網路時也打得開。財務資料不經過這裡，只快取畫面檔案。
const V = 'yoyu-v3';
const PAGES = ['/', '/ledger', '/calendar', '/review', '/wishes', '/world', '/settings'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(PAGES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const keep = (r) => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(V).then((x) => x.put(e.request, c)); } return r; };
  if (u.pathname.startsWith('/_next/static/') || u.pathname.startsWith('/assets/') || u.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(e.request).then((h) => h || fetch(e.request).then(keep)));
  } else {
    e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreVary: true }).then((h) => h || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
  }
});
