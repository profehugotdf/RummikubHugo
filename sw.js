// Service Worker del Rummikub — cachea lo esencial para que la app
// abra rápido como app instalada y también sin conexión.
const CACHE_NOMBRE = "rummikub-cache-v2";
const ARCHIVOS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NOMBRE).then((cache) => cache.addAll(ARCHIVOS)).catch(()=>{})
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(nombres.filter((n) => n !== CACHE_NOMBRE).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// El diccionario pesa varios MB: se baja una sola vez y después sale del caché
// (también funciona sin Internet). Lo demás: red primero, caché de respaldo.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.pathname.endsWith("/palabras.txt")) {
    e.respondWith(
      caches.match(e.request).then((guardado) => {
        if (guardado) return guardado;
        return fetch(e.request).then((resp) => {
          if (resp && resp.ok) {
            const copia = resp.clone();
            caches.open(CACHE_NOMBRE).then((cache) => cache.put(e.request, copia)).catch(()=>{});
          }
          return resp;
        });
      })
    );
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE_NOMBRE).then((cache) => cache.put(e.request, copia)).catch(()=>{});
        return resp;
      })
      .catch(() => caches.match(e.request))
  );
});
