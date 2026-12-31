/* Service worker template: vite.config.ts fills in the version and the file list. */
const NOM = 'lopez-sisters-';
const CACHE = NOM + '__VERSIO__';
const FITXERS = /*__FITXERS__*/[];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  // only this game's old caches: other apps may live on the same github.io domain
  e.waitUntil(
    caches.keys()
      .then((k) => Promise.all(k.filter((n) => n.startsWith(NOM) && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'ja') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const hit = await c.match(r.mode === 'navigate' ? './index.html' : r, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
      try {
        return await fetch(r);
      } catch {
        return new Response('Sense connexió', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    }),
  );
});
