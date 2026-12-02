const CACHE_NAME = "pocket-arcade-shell-v2";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const scope = self.registration.scope;
    const urls = [new URL("./", scope).href, new URL("manifest.webmanifest", scope).href, new URL("icon.svg", scope).href];
    try {
      const response = await fetch(new URL(".vite/manifest.json", scope));
      if (response.ok) {
        const manifest = await response.json();
        for (const entry of Object.values(manifest)) {
          if (entry.file) urls.push(new URL(entry.file, scope).href);
          for (const file of [...(entry.css || []), ...(entry.assets || [])]) {
            urls.push(new URL(file, scope).href);
          }
        }
      }
    } catch (error) {
      console.warn("Pocket Arcade asset precache manifest unavailable", error);
    }
    await cache.addAll([...new Set(urls)]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === "navigate") {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) || (await cache.match(new URL("./", self.registration.scope)));
      }
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response("This resource is not available offline yet.", {
        status: 503,
        headers: { "Content-Type": "text/plain" }
      });
    }
  })());
});
