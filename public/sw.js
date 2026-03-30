const CACHE_NAME = 'koku-runtime-v3';
const CACHEABLE_DESTINATIONS = new Set(['script', 'style', 'image', 'font', 'manifest']);

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter((cacheName) => cacheName !== CACHE_NAME)
        .map((cacheName) => caches.delete(cacheName)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate' || !CACHEABLE_DESTINATIONS.has(request.destination)) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);

    try {
      const networkResponse = await fetch(request);

      if (networkResponse.ok && !request.headers.has('range')) {
        await cache.put(request, networkResponse.clone());
      }

      return networkResponse;
    } catch (error) {
      if (cachedResponse) {
        return cachedResponse;
      }

      throw error;
    }
  })());
});
