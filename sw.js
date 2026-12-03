// Sydly Pro web - offline cache (Flutter 3.50 no longer ships one).
// Cache-first for same-origin GETs: app shell, canvaskit, and the drug DB asset
// are cached as they are fetched; after the first load the app works offline
// (the DB itself lives in IndexedDB after first open).
// Bump the cache name at each release so updates replace old files.
const CACHE = 'sydlypro-v1.2.8';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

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
    try {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone());
      }
      return res;
    } catch (e) {
      if (req.mode === 'navigate') {
        const cached = await caches.match('index.html');
        if (cached) return cached;
      }
      throw e;
    }
  })());
});
