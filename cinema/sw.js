/* 시네마 편집기 — service worker
   ⚠ 같은 사이트의 다른 앱(가계부·영어·놀이 등)과 캐시가 섞이지 않도록
   - 캐시 이름은 ddiane-cinema-* 만 사용하고, activate 때도 그것만 지운다.
   ⚠ index.html · styles.css · app.js 는 네트워크 우선(HTML과 JS 버전이 어긋나지 않게).
   HTML의 파일 주소에 붙은 ?v=2 은 버전을 올릴 때 함께 올린다.
   ⚠ frames/*.png(10장, 약 5MB)는 미리 받지 않고, 프레임 탭에서 볼 때 받아 캐시한다. */
var CACHE = 'ddiane-cinema-v2';
var PREFIX = 'ddiane-cinema-';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=2',
  './app.js?v=2',
  './manifest.json',
  './fonts/bodoni.woff2',
  './fonts/barlow-400.woff2',
  './fonts/barlow-600.woff2',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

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

function isCore(req, url) {
  if (req.mode === 'navigate') return true;
  var p = url.pathname;
  if (/\/$/.test(p)) return true;
  if (/\.html$/.test(p)) return true;
  if (/\.(css|js|json|webmanifest)$/.test(p)) return true;
  return false;
}

function fromCache(req, isNav) {
  return caches.match(req).then(function (hit) {
    if (hit) return hit;
    return caches.match(req, { ignoreSearch: true });
  }).then(function (hit) {
    if (hit) return hit;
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
      if (settled) return;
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

  if (isCore(req, url)) {
    var isNav = req.mode === 'navigate' || /\/$/.test(url.pathname) || /\.html$/.test(url.pathname);
    e.respondWith(netFirst(req, isNav));
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
