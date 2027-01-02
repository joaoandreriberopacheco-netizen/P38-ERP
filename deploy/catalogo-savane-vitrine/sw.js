/* Savane vitrine — shell PWA + cache de imagens */
const CACHE_SHELL = 'savane-vitrine-shell-v2';
const CACHE_IMG = 'savane-vitrine-img-v1';

const SHELL_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pwa/icon-32.png',
  './pwa/icon-192.png',
  './pwa/icon-512.png',
  './pwa/icon-512-maskable.png',
  './pwa/splash-portrait.png',
  './sw.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_SHELL);
      await cache.addAll(SHELL_URLS).catch(() => null);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('savane-vitrine-shell-') && k !== CACHE_SHELL)
          .map((k) => caches.delete(k)),
      );
      await Promise.all(
        keys
          .filter((k) => k.startsWith('savane-vitrine-img-') && k !== CACHE_IMG)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

function isNavigationRequest(request) {
  return request.mode === 'navigate' || request.destination === 'document';
}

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
  const { request } = event;
  if (request.method !== 'GET') return;

  if (isNavigationRequest(request)) {
    event.respondWith(
      (async () => {
        try {
          const net = await fetch(request);
          const cache = await caches.open(CACHE_SHELL);
          cache.put('./index.html', net.clone());
          return net;
        } catch {
          const cache = await caches.open(CACHE_SHELL);
          return (
            (await cache.match('./index.html')) ||
            (await cache.match('./')) ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
          );
        }
      })(),
    );
    return;
  }

  if (isImageGet(request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_IMG);
        const hit = await cache.match(request);
        if (hit) return hit;
        try {
          const res = await fetch(request);
          if (res && res.ok) cache.put(request, res.clone());
          return res;
        } catch (err) {
          const fallback = await cache.match(request);
          if (fallback) return fallback;
          throw err;
        }
      })(),
    );
  }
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
      const cache = await caches.open(CACHE_IMG);
      const list = data.urls.slice(0, 160);
      const chunk = 6;
      for (let i = 0; i < list.length; i += chunk) {
        await Promise.all(list.slice(i, i + chunk).map((u) => warmOne(cache, u)));
      }
    })(),
  );
});
