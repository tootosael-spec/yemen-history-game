const CACHE = "yemen-history-game-pwa-v7";
const CORE = ["./", "./index.html", "./manifest.json", "./icons/icon.svg"];
const DATA_URL = "https://raw.githubusercontent.com/tootosael-spec/yemen-history-game/main/data/cards.json";

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("yemen-history-game-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Keep the question bank fresh online, while retaining an offline copy.
  if (url.href.startsWith(DATA_URL)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(request);
        return cached || Response.error();
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    // Always try the network first for page navigations so published updates appear.
    if (request.mode === "navigate") {
      try {
        return await fetch(request, { cache: "no-store" });
      } catch {
        return (await caches.match("./index.html")) || Response.error();
      }
    }

    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return (await caches.match("./index.html")) || Response.error();
    }
  })());
});
