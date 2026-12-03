/* JejakPanen Verifikasi — service worker: cache halaman verifikasi + aset agar bisa dibuka offline setelah kunjungan pertama.
   Aturan fetch: kalau ada di cache dan URL responsnya persis sama dengan URL request, kembalikan dari cache;
   kalau tidak, fetch lewat URL string (request navigasi tidak boleh di-fetch ulang apa adanya di Chrome). */
const CACHE = 'jejakpanen-verifikasi-v2';
const ASSETS = ['/', '/index.html', '/styles.css', '/app.js', '/manifest.json', '/icon-192.png', '/icon-512.png', '/qr-buyer.png', '/qr-JP-BM-20261115-002.png', '/qr-JP-BM-20261122-006.png', '/qr-JP-BM-20261110-001.png', '/qr-JP-BM-20261124-007.png', '/?demo=JP-BM-20261119-004', '/?demo=JP-BM-20261115-002', '/?demo=JP-BM-20261122-006', '/?demo=JP-BM-20261110-001', '/?demo=JP-BM-20261124-007'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    /* Navigasi: kembalikan dari cache HANYA bila URL respons persis sama dengan
       URL request. Kalau tidak ada yang cocok, fetch manual — bila server me-redirect
       (mis. /petani -> /petani/), kembalikan respons redirect-nya apa adanya supaya
       browser yang mengikuti; mengembalikan respons hasil redirect justru ditolak
       Chrome (URL respons != URL request -> ERR_FAILED). */
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached && cached.url === event.request.url) return cached;
        return fetch(event.request.url, { redirect: 'manual' }).then((res) => {
          if (res.type === 'opaqueredirect') return res;
          if (res.ok && res.url === event.request.url) {
            var copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.ok && new URL(event.request.url).origin === self.location.origin) {
          var copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      });
    })
  );
});
