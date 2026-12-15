// Offline cache for the Vienna trip app. Bump VERSION on every deploy.
const VERSION = 'vienna-v7';
const TILES = 'vienna-tiles'; // map tiles survive app updates
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fonts/fraunces.woff2',
  './lib/maplibre-gl.js',
  './lib/maplibre-gl.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './art/alb-farm.jpg',
  './art/alb-gazelle.jpg',
  './art/alb-hvitsten.jpg',
  './art/alb-venice.jpg',
  './art/alb-waterlily.jpg',
  './art/bel-auvers.jpg',
  './art/bel-deathmaiden.jpg',
  './art/bel-judith.jpg',
  './art/bel-kiss.jpg',
  './art/bel-riedler.jpg',
  './art/khm-artofpainting.jpg',
  './art/khm-hunters.jpg',
  './art/khm-infanta.jpg',
  './art/khm-meadow.jpg',
  './art/khm-wedding.jpg',
  './art/leo-attersee.jpg',
  './art/leo-deadcity.jpg',
  './art/leo-deathlife.jpg',
  './art/leo-physalis.jpg',
  './art/leo-wally.jpg',
  './art/wm-burgtheater.jpg',
  './art/wm-floege.jpg',
  './art/wm-kurzweil.jpg',
  './art/wm-neulengbach.jpg',
  './art/wm-pallas.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Map style, tiles, fonts and sprites (OpenFreeMap): cache-first so the map works offline.
  if (url.hostname === 'tiles.openfreemap.org') {
    e.respondWith(caches.open(TILES).then(async cache => {
      const hit = await cache.match(req.url);
      if (hit) return hit;
      try {
        const res = await fetch(req.url, { mode: 'cors' });
        if (res.ok) cache.put(req.url, res.clone());
        return res;
      } catch (err) {
        return new Response('', { status: 504 });
      }
    }));
    return;
  }

  if (url.origin !== location.origin) return;
  // App files: serve from cache instantly, refresh in the background when online.
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const key = req.mode === 'navigate' ? './index.html' : req;
      const hit = await cache.match(key, { ignoreSearch: true });
      const net = fetch(req).then(res => {
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
