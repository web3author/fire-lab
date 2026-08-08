/* FIRE Lab service worker — one scope, several tools.
   Navigations: network-first, with the cached copy of *that page* as the offline
   fallback (index.html as a last resort, so a cold link still lands somewhere).
   Everything else: stale-while-revalidate — instant, self-healing, no manual bumps. */
/* One entry per URL. Cache.addAll() rejects outright on a duplicate request,
   which silently kills the whole install — so this list must stay deduplicated
   when branches that each add a page are merged together. */
const CACHE = 'firelab-v6';
const SHELL = [
  './', './index.html', './manifest.json',
  './shield.html', './roof.html', './goals.html',
  './paths.html', './harvest.html', './emi.html', './slate.html',
  './lib/kit.css', './lib/kit.js', './lib/chart.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isNav = req =>
  req.mode === 'navigate' ||
  req.destination === 'document' ||
  (req.headers.get('accept') || '').includes('text/html');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  if (isNav(req)) {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          // Key on the page actually requested — the suite has more than one.
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req)
        .then(hit => hit || caches.match('./index.html'))
        .then(hit => hit || caches.match('./')))
    );
    return;
  }

  // Styles, scripts, icons, manifest: cache instantly, refresh in the background.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
