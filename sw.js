/* 砂時計タイマー PWA Service Worker (v3)
   本体・音・画像は index.html にインライン済みなので、
   この一覧をキャッシュすればオフラインで起動できる。
   更新時は CACHE_VERSION を必ず上げること (例: 'hourglass-v4')。
   上げないとインストール済みの端末が古いキャッシュを出し続ける。
   設定タブ下部の版数表示 (index.html 内の「砂時計タイマー PWA v3」)
   も合わせて上げること。 */
const CACHE_VERSION = 'hourglass-v3';
const APP_CACHE = 'hourglass-app-' + CACHE_VERSION;

const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => cache.addAll(APP_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.startsWith('hourglass-app-') && k !== APP_CACHE)
          .map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;

  /* アプリ本体: cache-first、無ければネットワーク。
     遷移 (起動) は index.html へフォールバックしてオフライン起動する。 */
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => {
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
