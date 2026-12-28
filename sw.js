const VERSION = 'camfit-v1.10.0';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/util.js', './js/store.js', './js/logic.js', './js/charts.js', './js/ui.js',
  './js/screens/today.js', './js/screens/train.js', './js/screens/food.js', './js/screens/progress.js', './js/screens/settings.js', './js/screens/setup.js', './js/backup.js', './js/recipes.js', './js/tips.js', './js/screens/meals.js', './js/routines.js', './js/calc.js', './js/theme.js', './js/account.js', './js/cloud-config.js', './vendor/supabase.js', './js/diagrams.js',
  './img/bg-today.webp', './img/bg-train.webp', './img/bg-food.webp', './img/bg-progress.webp', './img/bg-settings.webp', './img/bg-today-wide.webp', './img/bg-train-wide.webp', './img/bg-food-wide.webp', './img/bg-progress-wide.webp', './img/bg-settings-wide.webp',
  './icons/apple-touch-icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/favicon-32.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Cache first for speed and offline use, refreshed in the background so updates arrive on the next launch.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
