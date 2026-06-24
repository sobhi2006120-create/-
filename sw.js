/* ============================================================
   صاري تطوير الأصالة - Service Worker
   ============================================================ */

const CACHE_NAME = 'sari-sheets-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) =>
      c.addAll([
        './',
        './index.html',
        './styles.css',
        './app.js',
        './api.js',
        './manifest.json',
        './assets/لوغو.png',
        './assets/خلفية.jpeg',
        'https://cdn.jsdelivr.net/npm/hyperformula@2.7.0/dist/hyperformula.min.js',
      ])
    )
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request))
  );
});
