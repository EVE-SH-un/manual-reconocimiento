// Manual de Reconocimiento · caché para que funcione con mala conexión
const V = 'un-manual-v3';
const BASE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then((c) => c.addAll(BASE).catch(() => {})));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // Firebase y demás, a su aire

  // la página: siempre lo último, y si no hay internet, lo guardado
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
    // siempre de internet y saltándose la caché del navegador: así los cambios llegan al momento
    e.respondWith(
      fetch(url.href, { cache: 'reload' })
        .then((r) => { const copia = r.clone(); caches.open(V).then((c) => c.put('./index.html', copia)); return r; })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // fotos y modelos: de la caché si están, y si no se bajan y se guardan
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r && r.ok && r.type === 'basic') { const copia = r.clone(); caches.open(V).then((c) => c.put(req, copia)); }
      return r;
    }).catch(() => hit))
  );
});
