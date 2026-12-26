// Keeps the app's own files so it opens without a connection. Shows the kept copy at once and
// fetches a fresh one for next time.
const CACHE = 'size-me-up-25';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const kept = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    const fresh = fetch(request).then((response) => {
      // A sign-in page arrives as a redirect: never keep that in place of the app.
      if (response.ok && !response.redirected && response.type === 'basic') cache.put(request, response.clone());
      return response;
    });
    if (kept) {
      fresh.catch(() => {});
      return kept;
    }
    return fresh;
  })());
});
