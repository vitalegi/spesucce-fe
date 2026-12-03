import { ApiError } from '@vitalegi/api-client'
import { isNetworkError } from '@/offline/network'

/** Messaggio leggibile per un errore delle API. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'Dati non validi'
      case 403:
        return "Operazione riservata all'owner della board"
      case 404:
        return 'Elemento non trovato'
      case 409:
        return conflictMessage(error.body)
      case 410:
        return 'Invito scaduto o già utilizzato'
      default:
        return `Errore del server (${error.status})`
    }
  }
  // fetch rifiuta con TypeError quando la rete manca: offline si possono solo aggiungere operazioni (FE-19)
  if (isNetworkError(error)) return "Sei offline: quest'operazione richiede la rete"
  return 'Errore di rete, riprova'
}

function conflictMessage(body: unknown): string {
  if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
    return body.error
  }
  return 'Operazione in conflitto con i dati esistenti'
}
