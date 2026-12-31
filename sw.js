// Offline support for Pocket Playroom.
// Files come from the network when it is reachable, which keeps the games up to date,
// and from this cache when it is not.
const CACHE = 'pocket-playroom-v2';
const FILES = ['./', 'manifest.json', 'js/main.js', 'js/engine.js', 'js/env.js', 'js/icons.js', 'js/lobby.js', 'js/pop.js', 'js/rhythm.js', 'js/catch.js', 'js/ride.js', 'js/coaster.js',
  'js/dinos.js', 'js/pick.js', 'js/dino.js', 'js/run.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
