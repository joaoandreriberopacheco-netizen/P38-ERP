/* Savane vitrine — cache de imagens (1.ª visita + uso offline parcial). */
const CACHE = 'savane-vitrine-img-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('savane-vitrine-img-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

function isImageGet(request) {
  if (request.method !== 'GET') return false;
  try {
    const p = new URL(request.url).pathname;
    return /\.(webp|avif|jpe?g|png|gif)$/i.test(p) || p.includes('/thumb-trim/');
  } catch {
    return false;
  }
}

self.addEventListener('fetch', (event) => {
  if (!isImageGet(event.request)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(event.request);
      if (hit) return hit;
      try {
        const res = await fetch(event.request);
        if (res && res.ok) cache.put(event.request, res.clone());
        return res;
      } catch (err) {
        const fallback = await cache.match(event.request);
        if (fallback) return fallback;
        throw err;
      }
    })(),
  );
});

async function warmOne(cache, url) {
  try {
    const req = new Request(url, { mode: 'no-cors', credentials: 'omit' });
    const hit = await cache.match(req);
    if (hit) return;
    const res = await fetch(req);
    if (res) await cache.put(req, res.clone());
  } catch {
    /* ignore */
  }
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'WARM_URLS' || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const list = data.urls.slice(0, 160);
      const chunk = 6;
      for (let i = 0; i < list.length; i += chunk) {
        await Promise.all(list.slice(i, i + chunk).map((u) => warmOne(cache, u)));
      }
    })(),
  );
});