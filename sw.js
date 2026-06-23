// ============================================================
// sw.js — Service Worker for Juego Clicker PWA
// Strategy: Cache-first + stale-while-revalidate
//
// BUMP CACHE_VERSION when deploying a new build.
// This deletes the old cache and re-fetches all files.
// localStorage player saves are NEVER touched by the SW.
// ============================================================

const CACHE_VERSION = 'juego-clicker-v1';

// All files to pre-cache on install
const PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './tutorial.css',
  './i18n.js',
  './save.js',
  './upgrades.js',
  './achievements.js',
  './cards.js',
  './prestige.js',
  './game.js',
  './tutorial.js',
  './manifest.json',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// ── Install: pre-cache everything ──────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: delete old caches ────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── Fetch: cache-first, network fallback ───────────────────
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (!['http:', 'https:'].includes(url.protocol)) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      // Serve from cache immediately; update in background (SWR)
      if (cached) {
        fetch(event.request)
          .then(res => {
            if (res && res.status === 200 && res.type === 'basic') {
              caches.open(CACHE_VERSION).then(c => c.put(event.request, res));
            }
          })
          .catch(() => {});
        return cached;
      }

      // Not in cache: fetch, store, return
      return fetch(event.request).then(res => {
        if (!res || res.status !== 200 || res.type !== 'basic') return res;
        const clone = res.clone();
        caches.open(CACHE_VERSION).then(c => c.put(event.request, clone));
        return res;
      }).catch(() => {
        // Offline + not cached: return index.html for navigation
        if (event.request.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});