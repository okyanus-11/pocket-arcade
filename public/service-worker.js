const CACHE_NAME = "pocket-arcade-shell-v4";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const scope = self.registration.scope;
    const urls = [
      new URL("./", scope).href,
      new URL("index.html", scope).href,
      new URL("manifest.webmanifest", scope).href,
      new URL("icon.svg", scope).href
    ];

    // The build script emits this list from Vite's hashed production assets.
    const manifestResponse = await fetch(new URL("precache-manifest.json", scope));
    if (!manifestResponse.ok) {
      throw new Error(`Precache manifest request failed: ${manifestResponse.status}`);
    }
    const assets = await manifestResponse.json();
    for (const asset of assets) urls.push(new URL(asset, scope).href);

    await cache.addAll([...new Set(urls)]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith("pocket-arcade-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === "navigate") {
      const cachedPage = (await cache.match(request, { ignoreSearch: true, ignoreVary: true })) ||
        (await cache.match(new URL("index.html", self.registration.scope))) ||
        (await cache.match(new URL("./", self.registration.scope)));
      if (cachedPage) return cachedPage;

      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return new Response("Pocket Arcade is not available offline yet.", {
          status: 503,
          headers: { "Content-Type": "text/plain" }
        });
      }
    }

    const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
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
