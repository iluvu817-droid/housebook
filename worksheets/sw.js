/* 학습지 카드함 — service worker
   ⚠ 같은 사이트의 다른 앱(가계부·물·영어·12주·ORT)과 캐시가 섞이지 않도록
   - 캐시 이름은 ddiane-worksheets-* 만 쓰고, 정리할 때도 그 접두사만 지운다.
   ⚠ index.html · styles.css · app.js · manifest 는 네트워크 우선으로 받아
   HTML과 JS 버전이 어긋나지 않게 한다(4초 안에 응답이 없거나 오프라인이면 캐시로 폴백).
   index.html의 파일 주소에는 ?v=1 쿼리가 붙어 있다 — 버전을 올릴 때 함께 올린다. */
var CACHE = 'ddiane-worksheets-v1';
var PREFIX = 'ddiane-worksheets-';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=1',
  './app.js?v=1',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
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

/* 앱을 이루는 핵심 파일(HTML·CSS·JS·manifest)은 늘 네트워크에서 새로 받는다 */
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
    function fallback() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fromCache(req, isNav).then(function (hit) { resolve(hit || Response.error()); });
    }
    timer = setTimeout(fallback, NET_TIMEOUT);
    fetch(req).then(function (res) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      resolve(res);
    }).catch(fallback);
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  /* 다른 출처(폰트·학습지 사이트)는 서비스워커가 건드리지 않는다 */
  if (url.origin !== self.location.origin) return;
  /* 이 앱 폴더(/housebook/worksheets/) 안의 요청만 다룬다 */
  if (url.pathname.indexOf('/housebook/worksheets/') !== 0) return;

  var isNav = req.mode === 'navigate' || /\/$/.test(url.pathname) || /\.html$/.test(url.pathname);
  if (isCore(req, url)) {
    e.respondWith(netFirst(req, isNav));
  } else {
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
          }
          return res;
        });
      })
    );
  }
});
