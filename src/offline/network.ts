import { ref } from 'vue'

/**
 * Stato della rete visto dall'app: parte da `navigator.onLine`, segue gli eventi online/offline del browser e viene
 * corretto dall'esito delle chiamate (un errore di rete vale come offline, una risposta come online).
 */
export const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine)

export function setOnline(value: boolean) {
  online.value = value
}

/** `fetch` rifiuta con TypeError quando la richiesta non parte o non arriva (rete assente, server irraggiungibile). */
export function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError
}

export function installNetworkListeners(target: Window = window) {
  target.addEventListener('online', () => setOnline(true))
  target.addEventListener('offline', () => setOnline(false))
}
