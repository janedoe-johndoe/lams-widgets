const CACHE_NAME = 'lams-budget-v16';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=16',
  './app.js?v=16',
  './manifest.json?v=16',
  './icons/icon-192.png?v=16',
  './icons/icon-512.png?v=16',
  './icons/apple-touch-icon.png?v=16'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  // Never intercept cross-origin API/CDN requests (Apple Music, TMDB, TVMaze, AniList, Wiki)
  if (url.origin !== self.location.origin && !isFont) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || (response.status !== 200 && response.type !== 'opaque')) return response;
        if (response.type === 'basic' || isFont) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
