/* 风人院 Studio 轻量 PWA Service Worker（仅缓存客户端外壳，绝不拦截 /api 实时接口） */
const CACHE_NAME = 'fry-studio-shell-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['./studio.html', './studio-manifest.webmanifest', './studio-icon.svg']).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 实时 API 与跨域请求直接走网络，确保内容 1 秒生效、永不读旧缓存
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;

  // Network-first 策略：联网拿最新客户端，断网兜底打开客户端壳
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (url.pathname.endsWith('studio.html') || url.pathname.includes('/assets/'))) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
