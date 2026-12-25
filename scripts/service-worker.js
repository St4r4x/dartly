/* global self, caches, location, fetch, Response, __PAGE__, __FILES__, __VERSION__ */
// Modèle du service worker : `build-web.mjs` remplace les noms entre `__`.
// Toute l'app est gardée d'un bloc, pour marcher hors ligne et ne jamais mélanger deux versions.
const CACHE = 'dartly-' + __VERSION__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(__FILES__)));
});

// Sans `skipWaiting`, une version prête attend que l'ancienne soit fermée. La page peut demander à ne pas attendre.
self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((name) => name.startsWith('dartly-') && name !== CACHE).map((name) => caches.delete(name))),
    ),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    // Toutes les adresses de l'app ouvrent la même page. Elle est écrite ici : un cache ne peut pas en rendre une vieille.
    event.respondWith(new Response(__PAGE__, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  } else {
    event.respondWith(caches.match(request, { cacheName: CACHE }).then((hit) => hit ?? fetch(request)));
  }
});
