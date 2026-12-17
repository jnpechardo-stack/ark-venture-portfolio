// Offline cache. After changing any app file run: node test/stamp.js (it updates VERSION).
const VERSION = 'arkportfolio-0c58118284';
const FILES = ['./', 'index.html', 'map.html', 'paper.html', 'theme.css', 'logo.svg', 'i18n.js', 'lang/en.js', 'lang/fil.js', 'lang/ceb.js', 'lang/ilo.js', 'scoring.js', 'data.js', 'form.js', 'paper.js', 'map.js', 'pwa.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('arkportfolio-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET') return; e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request))); });
