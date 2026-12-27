// Self-unregistering cleanup worker for browsers with a stale Service Worker
// left over from a previous app on localhost:3000.
// NIMO-Travels never registers a Service Worker for normal visitors.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch {
        // Ignore cache cleanup errors
      }
      await self.registration.unregister();
    })()
  );
});
