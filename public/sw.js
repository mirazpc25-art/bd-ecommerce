// Keep the site installable as a PWA, but do not cache HTML or hashed build assets.
// Serving an HTML shell from a different deployment than its JS chunks can leave
// the React app blank until the user performs a hard refresh.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("digital-point-"))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});
