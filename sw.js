/* التقييمات الأسبوعية — service worker
   - content.json: network first (so new weeks appear without reinstalling)
   - PDFs: cache first, then network (download once, read offline after)
   - shell: cache first with background refresh
*/
var SHELL = 'assess-shell-v14';
var PDFS = 'assess-pdfs-v4';
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      return c.addAll(SHELL_FILES).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL && k !== PDFS) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // المحتوى: من النت الأول عشان التحديثات تظهر فورًا
  if (/\/content\.json$/.test(url.pathname)) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(function (r) {
          var copy = r.clone();
          caches.open(SHELL).then(function (c) { c.put(req, copy); });
          return r;
        })
        .catch(function () { return caches.match(req); })
    );
    return;
  }

  // ملفات PDF: من النت الأول (عشان أي تصحيح يظهر)، ومن الكاش لما مفيش نت
  if (/\.pdf$/i.test(url.pathname)) {
    e.respondWith(
      fetch(req)
        .then(function (r) {
          if (r && r.ok) {
            var copy = r.clone();
            caches.open(PDFS).then(function (c) { c.put(req, copy); });
          }
          return r;
        })
        .catch(function () {
          return caches.open(PDFS).then(function (c) { return c.match(req); });
        })
    );
    return;
  }

  // قشرة التطبيق: من النت الأول دايمًا (بتخطي كاش المتصفح) عشان أي تحديث يوصل،
  // ومن الكاش بس لما مفيش نت.
  e.respondWith(
    fetch(req, { cache: 'reload' })
      .then(function (r) {
        if (r && r.ok) {
          var copy = r.clone();
          caches.open(SHELL).then(function (c) { c.put(req, copy); });
        }
        return r;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
        });
      })
  );
});
