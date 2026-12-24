// Offline copy. Every file of one version is stored together, so the app never mixes versions.
const CACHE = 'mathstat-99d881b299f7', FONTS = 'mathstat-fonts';
const SHELL = ["./", "app.css", "app.js", "boot.js", "data.bin", "icons/favicon-64.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "manifest.webmanifest", "mathjax/tex-svg.js", "pages/h01.bin", "pages/h02.bin", "pages/h03.bin", "pages/h04.bin", "pages/h05.bin", "pages/h06.bin", "pages/h07.bin", "pages/h08.bin", "pages/h09.bin", "pages/h10.bin", "pages/h11.bin", "pages/h12.bin", "pages/h13.bin", "pages/h14.bin", "pages/h15.bin", "pages/h16.bin", "pages/h17.bin", "pages/h18.bin", "pages/h19.bin", "pages/h20.bin", "pages/h21.bin", "pages/h22.bin", "pages/h23.bin", "pages/h24.bin", "pages/h25.bin", "pages/h26.bin"];
const fill = () => caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))));
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mathstat-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Other apps on the same address can clear every cache, so the page asks for a refill on each start.
self.addEventListener('message', e => {
  if (e.data === 'ensure') e.waitUntil(caches.open(CACHE).then(c => c.keys()).then(k => k.length < SHELL.length ? fill() : null).catch(() => {}));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }))).catch(() => new Response('', { headers: { 'Content-Type': 'text/css' } })));
    return;
  }
  if (url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
