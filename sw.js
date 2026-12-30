'use strict';
/* Permite abrir la app sin internet: guarda una copia de sus archivos en el navegador. */
const CACHE = 'mc-v1';
const APP = ['./', 'index.html', 'app.css', 'core.js', 'nube.js', 'respaldo.js', 'vistas.js', 'visor.js', 'libros.js', 'albumes.js',
  'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
/* piezas de terceros: lector de PDF, exportar a PDF, fecha de las fotos y tipografías */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const EXTRA = [PDFJS + 'pdf.min.mjs', PDFJS + 'pdf.worker.min.mjs',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.umd.js',
  'https://cdn.jsdelivr.net/npm/piexifjs@1.0.6/piexif.js'];
const HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

async function keep(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(APP);
  await Promise.allSettled(EXTRA.map(url => cache.add(url)));   // si falla una, se guardará al usarla
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== CACHE && name.startsWith('mc-')) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (HOSTS.includes(url.hostname)) {          // versiones fijas: primero la copia guardada
    e.respondWith(caches.match(request.url).then(hit => hit || fetch(request.url, { mode: 'cors' }).then(r => keep(request.url, r))));
  } else if (url.origin === location.origin) { // la app: primero la versión nueva; sin conexión, la copia
    e.respondWith((async () => {
      const saved = () => caches.match(request, { ignoreSearch: true });
      const fresh = fetch(request).then(r => keep(request, r));
      const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved);
      try { return await Promise.race([fresh, slow]) || await fresh; }
      catch (err) { return await saved() || Response.error(); }
    })());
  }
});
