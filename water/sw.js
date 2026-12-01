/* 띠아네 물마시기 — service worker
   ⚠ 같은 사이트의 다른 앱(가계부 등)과 캐시가 섞이지 않도록
   - 캐시 이름은 ddiane-water-* 만 사용
   - 정리(activate) 때도 ddiane-water-* 캐시만 지운다
   ⚠ index.html · styles.css · app.js 같은 핵심 앱 파일은 네트워크 우선으로 받아
   HTML과 JS 버전이 어긋나지 않게 한다(오프라인이면 캐시로 폴백).
   index.html의 파일 주소에는 ?v=8 버전 쿼리가 붙어 있다 — 버전을 올릴 때 함께 올린다. */
var CACHE = 'ddiane-water-v8';
var PREFIX = 'ddiane-water-';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=8',
  './app.js?v=8',
  './manifest.json',
  './fonts/Jua-Regular.woff2',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

/* 네트워크가 늦을 때 캐시로 넘어가기까지 기다리는 시간(ms) */
var NET_TIMEOUT = 4000;

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ASSETS.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

/* 앱을 이루는 핵심 파일(HTML·CSS·JS·manifest)인지 — 이 파일들은 늘 새로 받는다 */
function isCore(req, url) {
  if (req.mode === 'navigate') return true;
  var p = url.pathname;
  if (/\/$/.test(p)) return true;                 /* './' → 폴더( index.html ) */
  if (/\.html$/.test(p)) return true;
  if (/\.(css|js|json|webmanifest)$/.test(p)) return true;
  return false;
}

function fromCache(req, isNav) {
  return caches.match(req).then(function (hit) {
    if (hit) return hit;
    /* 버전 쿼리가 달라도 같은 파일이면 캐시에서 (오프라인 대비) */
    return caches.match(req, { ignoreSearch: true });
  }).then(function (hit) {
    if (hit) return hit;
    /* 페이지 요청만 index.html 로 대신한다 (JS·CSS 는 잘못된 내용을 주지 않는다) */
    if (!isNav) return null;
    return caches.match('./index.html');
  });
}

function netFirst(req, isNav) {
  return new Promise(function (resolve) {
    var settled = false, timer = null;
    function waitCache() {
      clearTimeout(timer);
      fromCache(req, isNav).then(function (hit) { resolve(hit || Response.error()); });
    }
    timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      waitCache();
    }, NET_TIMEOUT);
    fetch(req).then(function (res) {
      if (settled) return;            /* 이미 캐시로 응답함 */
      settled = true;
      clearTimeout(timer);
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      resolve(res);
    }).catch(function () {
      if (settled) return;
      settled = true;
      waitCache();
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* 핵심 앱 파일은 네트워크 우선 → 새 버전이 바로 반영되고, 오프라인이면 캐시 */
  if (isCore(req, url)) {
    var isNav = req.mode === 'navigate' || /\/$/.test(url.pathname) || /\.html$/.test(url.pathname);
    e.respondWith(netFirst(req, isNav));
    return;
  }

  /* 나머지(아이콘·폰트 등)는 캐시 우선 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
