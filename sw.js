/* ============================================================
   SERVICE WORKER — Hábitos PWA
   Estrategia: Cache-first para assets, Network-first para
   navegación. Funciona 100% offline tras la primera carga.
   ============================================================ */

const CACHE_NAME = 'habitos-v1';

// Assets a cachear en la instalación
const PRECACHE_ASSETS = [
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

/* ── INSTALL: pre-cachear todos los assets ── */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    })
  );
  // Activar inmediatamente sin esperar a que se cierren otras pestañas
  self.skipWaiting();
});

/* ── ACTIVATE: limpiar caches viejos ── */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  // Tomar control de todos los clientes inmediatamente
  self.clients.claim();
});

/* ── FETCH: Cache-first con fallback a red ── */
self.addEventListener('fetch', (event) => {
  // Solo manejar peticiones GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      // Si no está en cache, buscar en red y cachear la respuesta
      return fetch(event.request)
        .then((response) => {
          // Solo cachear respuestas válidas
          if (!response || response.status !== 200 || response.type === 'error') {
            return response;
          }
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
          return response;
        })
        .catch(() => {
          // Sin red y sin cache: devolver index.html como fallback
          if (event.request.destination === 'document') {
            return caches.match('./index.html');
          }
        });
    })
  );
});
