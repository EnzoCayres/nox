/* Axis · service worker
   Com internet: sempre busca a versão mais nova (rede primeiro, sem cache do navegador).
   Sem internet: usa a última versão guardada no aparelho.
   Ao publicar uma versão nova, aumente o número de VERSION. */
const VERSION = 10;
const CACHE = `nox-v${VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/utils.js',
  './js/store.js',
  './js/app.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

// cache: 'reload' ignora o cache HTTP do navegador (era isso que misturava versões)
const fresh = (url) => new Request(url, { cache: 'reload' });

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => fetch(fresh(a)).then((res) => {
        if (!res.ok) throw new Error(`${a}: ${res.status}`);
        return c.put(a, res);
      }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNav = req.mode === 'navigate';
  const key = isNav ? './index.html' : req;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // rede primeiro, com limite de 4 s para não travar em internet ruim
      const res = await Promise.race([
        fetch(isNav ? fresh('./index.html') : new Request(req, { cache: 'no-cache' })),
        new Promise((_, reject) => setTimeout(() => reject(new Error('lento')), 4000)),
      ]);
      if (res && res.ok && res.type === 'basic') cache.put(key, res.clone());
      return res;
    } catch (e) {
      const cached = await cache.match(key, { ignoreSearch: true });
      if (cached) return cached;
      return new Response('Sem conexão e sem cópia salva.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
