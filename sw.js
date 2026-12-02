// 調査日誌 — Service Worker
//
// 方針：通信を優先する。圏外のときだけ、手元の控えを使う（写しこみ看板と同じ）。
//   ・オンライン → 毎回サーバから取る＝更新がすぐ反映される
//   ・圏外       → 手元の控えを返す＝アプリが開く
// 日誌のデータ（IndexedDB）はここでは扱わない。

const CACHE = 'nippouapp-v1';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './exceljs.min.js', './FileSaver.min.js',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('nippouapp-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const key = (req.mode === 'navigate' && url.pathname.endsWith('/')) ? './index.html' : req;
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key, { ignoreSearch: true }).then(hit =>
      hit || new Response('オフラインです', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })))
  );
});
