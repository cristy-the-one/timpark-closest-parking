// Service worker for the Timpark finder. Makes the app installable and fully
// usable offline. All paths are relative so it works under the GitHub Pages
// subpath (/timpark-closest-parking/).
//
// Update strategy: bump CACHE_VERSION whenever the cached files change. Static
// assets use stale-while-revalidate (instant load + offline, refreshed in the
// background), and navigations are network-first so a new deploy shows up as
// soon as you are online.
const CACHE_VERSION = "timpark-v3";

const ASSETS = [
  "index.html",
  "styles.css",
  "app.js",
  "manifest.webmanifest",
  "data/timpark_data.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const network = await fetch(request);
        const cache = await caches.open(CACHE_VERSION);
        cache.put(request, network.clone());
        return network;
      } catch {
        return (await caches.match(request)) || (await caches.match("index.html"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    const network = fetch(request).then(response => {
      if (response && response.ok) {
        caches.open(CACHE_VERSION).then(cache => cache.put(request, response.clone()));
      }
      return response;
    }).catch(() => null);
    return cached || (await network) || new Response("", { status: 504 });
  })());
});
