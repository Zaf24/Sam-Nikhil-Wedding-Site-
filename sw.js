const files = /* precache */ [];
const version = /* version */ "dev";
const prefix = `sn-wedding:${self.registration.scope}:`;
const cacheName = prefix + version;
const shell = new URL('index.html', self.registration.scope).href;
const urls = new Set(files.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...urls])));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const isPage = request.mode === 'navigate';
  if (!isPage && !urls.has(request.url)) return;
  // Match known static files as they were precached. Module and CSS requests can
  // carry an Origin header that the precache request lacked on hosts with Vary: Origin.
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(isPage ? shell : request.url) ?? fetch(request)));
});
