// Service worker di spesucce (FE-19), generato in build da build/serviceWorker.ts, che sostituisce i segnaposto di
// PRECACHE e VERSION con l'elenco dei file dell'app e la versione della build.
// - installazione: salva l'app (HTML, JS, CSS, icone) in una cache con la versione nel nome;
// - attivazione: cancella le cache delle versioni precedenti e prende il controllo delle pagine aperte;
// - navigazione: prima la rete (cosi' si vede sempre l'ultima versione), senza rete l'index.html salvato;
// - file dell'app: prima la cache (hanno l'hash nel nome, non cambiano), poi la rete;
// - /api e richieste verso altri siti: mai in cache, vanno sempre in rete (i dati offline li gestisce l'app).
const PRECACHE = __PRECACHE__
const VERSION = __VERSION__
const CACHE = `spesucce-${VERSION}`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return
  }
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await caches.match('/index.html')) ?? (await caches.match('/')) ?? Response.error(),
      ),
    )
    return
  }
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ??
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
