const version = "sz-practice-2";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll([
          "/practice.html",
          "/icon.svg",
          "/sz-192.png",
          "/sz-512.png",
          "/manifest.webmanifest",
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) => event.waitUntil(Promise.all([self.clients.claim(),caches.delete("sz-practice-1")])));
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    ![
      "/practice.html",
      "/icon.svg",
      "/sz-192.png",
      "/sz-512.png",
      "/manifest.webmanifest",
    ].includes(url.pathname)
  )
    return;
  event.respondWith(
    caches.open(version).then(async (cache) => {
      try {
        const response = await fetch(event.request);
        if (response.ok && !response.redirected)
          await cache.put(url.pathname, response.clone());
        return response;
      } catch {
        return cache.match(url.pathname);
      }
    }),
  );
});
