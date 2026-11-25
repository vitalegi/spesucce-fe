// Service worker minimo: rende l'app installabile come PWA.
// Nessuna cache applicativa per ora; le cache non elencate vengono eliminate all'attivazione.
const CURRENT_CACHES = []

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys()
      await Promise.all(
        cacheNames
          .filter((name) => !CURRENT_CACHES.includes(name))
          .map((name) => caches.delete(name)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', () => {
  // network-only: il browser gestisce la richiesta normalmente
})
