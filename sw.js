const CACHE_PREFIX = 'xiaozhangben-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const OFFLINE_URL = new URL('./index.html', self.location.href).href;
const APP_SHELL = [
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
].map((path) => new URL(path, self.location.href).href);

function emergencyOfflinePage() {
  return new Response(`<!doctype html>
    <html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>小牛账本</title><style>body{margin:0;padding:48px 24px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;background:#f4f1ea;color:#1e604b;text-align:center}h1{font-size:30px;margin-top:25vh}p{color:#557269;line-height:1.7}</style>
    <h1>小牛账本</h1><p>离线页面还没有准备完成。<br>请连接网络后刷新一次。</p></html>`, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (!response) throw new Error('Empty navigation response');
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(OFFLINE_URL, response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match(OFFLINE_URL)) || emergencyOfflinePage();
      }
    })());
    return;
  }
  event.respondWith(
    caches.match(event.request).then(async (cached) => {
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        if (!response) throw new Error('Empty asset response');
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(event.request, response.clone());
        }
        return response;
      } catch (_) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })
  );
});
