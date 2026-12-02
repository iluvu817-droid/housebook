/* Bobo English — service worker
   ⚠ 같은 사이트의 다른 앱(가계부·물·12주)과 캐시가 섞이지 않도록
   - 캐시 이름은 ddiane-english-* 만 사용
   - activate 때도 ddiane-english-* 캐시만 정리한다
   - html · css · js 는 네트워크 우선(오프라인이면 캐시로 폴백)
   - audio · icon 은 캐시 우선(내용이 바뀌지 않는 파일) */
var CACHE = 'ddiane-english-v4';
var PREFIX = 'ddiane-english-';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=4',
  './app.js?v=4',
  './data.js?v=4',
  './manifest.json',
  './fonts/Fredoka.woff2',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];
var NET_TIMEOUT = 3500;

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

function fromCache(req) {
  return caches.open(CACHE).then(function (c) { return c.match(req, { ignoreSearch: true }); });
}

function timeboxedFetch(req) {
  return new Promise(function (resolve, reject) {
    var done = false;
    var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('timeout')); } }, NET_TIMEOUT);
    fetch(req).then(function (res) {
      if (done) return;
      done = true; clearTimeout(timer); resolve(res);
    }).catch(function (err) {
      if (done) return;
      done = true; clearTimeout(timer); reject(err);
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  var path = url.pathname;
  var isAppFile = /\.(html|css|js|json)$/.test(path) || path.slice(-1) === '/';

  if (isAppFile) {
    /* 네트워크 우선 */
    e.respondWith(
      timeboxedFetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return fromCache(req).then(function (hit) {
          return hit || new Response('', { status: 504, statusText: 'offline' });
        });
      })
    );
    return;
  }

  /* 오디오 · 이미지 · 폰트: 캐시 우선 */
  e.respondWith(
    fromCache(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      });
    })
  );
});
