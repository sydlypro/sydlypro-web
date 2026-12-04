// Sydly Pro web - offline cache (v1.2.9).
// Network-first for the app shell (index, scripts, manifest) so a new release is picked up on the next open;
// cache-first only for big files that rarely change (the drug database, wasm, canvaskit, icons, fonts).
// If the network is down, the cached copy is used, so the app still opens offline.
// Bump CACHE at each release so old files are removed.
const CACHE = 'sydlypro-v1.2.9-nodose';
const BIG = /(\.db$|\.wasm$|canvaskit|\/icons\/|\.otf$|\.ttf$|\.woff2?$)/;

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (BIG.test(url.pathname)) {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (e) {
      const hit = await cache.match(req);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const idx = await cache.match('index.html') || await cache.match('./');
        if (idx) return idx;
      }
      throw e;
    }
  })());
});
