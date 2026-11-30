/* 우리집 가계부 — 서비스 워커
 * 앱 껍데기(HTML/CSS/JS/아이콘)만 캐시하고, 구글시트(Apps Script) 요청은 절대 캐시하지 않는다.
 * 파일을 고치면 CACHE 버전을 올리면 새로 받는다.
 */
const CACHE = 'housebook-v2.1.5';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=1.2.2',
  './app.js?v=1.2.2',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  // 캐시 버전을 올렸을 때는 브라우저 HTTP 캐시를 건너뛰고 새 파일을 받는다
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) =>
        Promise.all(
          ASSETS.map((u) =>
            fetch(new Request(u, { cache: 'reload' }))
              .then((res) => (res && res.ok ? c.put(u, res) : null))
              .catch(() => null)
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
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 구글시트 API·외부 요청은 손대지 않는다.
  if (url.origin !== self.location.origin) return;

  // 문서는 네트워크 우선(새 버전 반영), 실패 시 캐시.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // 나머지는 캐시 우선.
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
    })
  );
});
