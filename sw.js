const CACHE = 'artesanias-app-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './logo.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.allSettled(
          CORE.map((asset) =>
            cache.add(asset).catch(() => {
              // Evita fallar instalación si un recurso opcional no existe.
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type !== 'basic') return response;
          const responseClone = response.clone();
          caches.open(CACHE).then((cache) => cache.put(e.request, responseClone)).catch(() => {});
          return response;
        })
        .catch(() => caches.match('./index.html').then((fallback) => fallback || caches.match('./')));
    })
  );
});
