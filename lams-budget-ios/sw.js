const CACHE_NAME = 'lams-budget-v182';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=182',
  './firebase-cloud.js?v=182',
  './app.js?v=182',
  './manifest.json?v=182',
  './icons/icon-192.png?v=182',
  './icons/icon-512.png?v=182',
  './icons/apple-touch-icon.png?v=182',
  './stickers/1-doi-mat.png',
  './stickers/2-nhan-it-is-what-it-is.png',
  './stickers/3-ca-sao-vang.png',
  './stickers/4-cuc-ao.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(ASSETS.map((asset) =>
        fetch(new Request(asset, { cache: 'no-cache' }))
          .then((res) => (res && res.ok ? cache.put(asset, res) : null))
          .catch(() => null)
      ))
    ).then(() => self.skipWaiting())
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
  // Never intercept cross-origin API/CDN requests (Apple Music, IMDb, TMDB, TVMaze, AniList, Wiki, LRCLIB)
  if (url.origin !== self.location.origin && !isFont) return;

  // Network-First with cache:'no-cache' for same-origin app shell (bypasses GitHub Pages 10-min HTTP max-age on iOS!)
  if (url.origin === self.location.origin) {
    const netReq = new Request(event.request, { cache: 'no-cache' });
    event.respondWith(
      fetch(netReq).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // Cache-First for Google Fonts
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || (response.status !== 200 && response.type !== 'opaque')) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetCard = (event.notification.data && (event.notification.data.cardId || event.notification.data.card)) || 'garden';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ('focus' in client) {
          client.postMessage({ type: 'open-card', cardId: targetCard });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(`./index.html?card=${encodeURIComponent(targetCard)}`);
      }
      return null;
    })
  );
});
