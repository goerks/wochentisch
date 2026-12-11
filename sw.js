/* Service Worker (Architektur 3.8): Precache aller App-Dateien, Cache-first, Update-Hinweis statt stillem Wechsel. */
const VERSION = '1.0.0'; // SemVer, gleich wie js/version.js (Unit-Test)
const BUILD = 'dev'; // wird beim Pages-Deploy durch den Commit-Hash ersetzt
const CACHE = `wochentisch-${VERSION}-${BUILD}`;
const PRECACHE = [
  './',
  './index.html',
  './print-frame.html',
  './print.html',
  './js/print-page.js',
  './manifest.webmanifest',
  './LICENSE',
  './css/tokens.css',
  './css/app.css',
  './css/print.css',
  './js/app.js',
  './js/categories.js',
  './js/clock.js',
  './js/dates.js',
  './js/geometry.js',
  './js/html.js',
  './js/ics.js',
  './js/layout.js',
  './js/markers.js',
  './js/model.js',
  './js/persist.js',
  './js/planweek.js',
  './js/platform.js',
  './js/print.js',
  './js/scan-logic.js',
  './js/scan-worker.js',
  './js/store.js',
  './js/texts.js',
  './js/version.js',
  './js/ui/dialogs.js',
  './js/ui/dnd.js',
  './js/ui/calendar.js',
  './js/ui/components.js',
  './js/ui/guide.js',
  './js/ui/radios.js',
  './js/ui/tapguard.js',
  './js/ui/icons.js',
  './js/ui/overlay.js',
  './js/ui/picker.js',
  './js/ui/print-run.js',
  './js/ui/print-help.js',
  './js/ui/router.js',
  './js/ui/scan-client.js',
  './js/ui/state.js',
  './js/ui/toast.js',
  './js/ui/views/dishes.js',
  './js/ui/views/more.js',
  './js/ui/views/print.js',
  './js/ui/views/scan.js',
  './js/ui/views/templates.js',
  './js/ui/views/week.js',
  './vendor/js-aruco2/cv.js',
  './vendor/js-aruco2/aruco.js',
  './vendor/js-aruco2/LICENSE.txt',
  './vendor/js-aruco2/SOURCE.txt',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))));
  // kein automatisches skipWaiting(): die App zeigt «Neue Version verfügbar»
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('wochentisch-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'GET_VERSION') event.source?.postMessage({ type: 'VERSION', version: VERSION, build: BUILD });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Eigene Seiten (Druckrahmen, Druckseite, E-D64) direkt, sonst die App
    const own = /\/(print-frame|print)\.html$/.test(url.pathname);
    event.respondWith(caches.match(own ? req : './index.html', { ignoreSearch: true }).then((r) => r || fetch(req)));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
});
