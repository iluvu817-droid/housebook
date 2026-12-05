/* 띠용이 파닉스 — service worker
   ⚠ 같은 사이트의 다른 앱(가계부·ORT·영어 등)과 캐시가 섞이지 않도록
     캐시 이름은 ddiane-phonics-* 만 쓰고, 정리할 때도 그 접두사만 지운다.
   ⚠ index.html · styles.css · app.js · manifest 는 네트워크 우선(4초) → 실패하면 캐시.
   ⚠ audio/ 는 한 번 들으면 캐시에 남겨 오프라인에서도 다시 들을 수 있게 한다(캐시 우선). */
var CACHE = 'ddiane-phonics-v1';
var PREFIX = 'ddiane-phonics-';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=1',
  './app.js?v=1',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './audio/s-A-us.mp3',
  './audio/s-B-us.mp3',
  './audio/s-C-us.mp3',
  './audio/p-good-us.mp3'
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

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  // 오디오: 캐시 우선, 없으면 받아서 저장
  if (/\/audio\/.*\.mp3$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && (res.ok || res.type === 'opaque')) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return new Response('', { status: 504 }); });
      })
    );
    return;
  }

  if (!isCore(req, url)) return;

  e.respondWith(
    new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        caches.match(req).then(function (hit) { resolve(hit || fetch(req)); });
      }, NET_TIMEOUT);
      fetch(req).then(function (res) {
        if (!done) {
          done = true;
          clearTimeout(timer);
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          resolve(res);
        }
      }).catch(function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        caches.match(req).then(function (hit) {
          resolve(hit || new Response('offline', { status: 503, headers: { 'content-type': 'text/plain' } }));
        });
      });
    })
  );
});
