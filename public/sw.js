// Keeps the app's own files so it opens without a connection. Shows the kept copy at once and
// fetches a fresh one. When the fresh one is a newer version, the open pages are told, so they can
// switch to it without anyone having to reload an installed app by hand.
const CACHE = 'size-me-up-29';

// What tells one version of a file from the next.
const stamp = (response) => response.headers.get('etag') ?? `${response.headers.get('last-modified')}/${response.headers.get('content-length')}`;
async function announce() {
  for (const client of await self.clients.matchAll({ type: 'window' })) client.postMessage({ type: 'newer' });
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const kept = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    const fresh = fetch(request, kept ? { cache: 'no-cache' } : undefined).then(async (response) => {
      // A sign-in page arrives as a redirect: never keep that in place of the app.
      if (response.ok && !response.redirected && response.type === 'basic') {
        const newer = kept && stamp(kept) !== stamp(response);
        await cache.put(request, response.clone());
        if (newer) announce();
      }
      return response;
    });
    if (kept) {
      event.waitUntil(fresh.catch(() => {}));
      return kept;
    }
    return fresh;
  })());
});
