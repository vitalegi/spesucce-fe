import { createAuthenticatedApiClient } from '@vitalegi/auth-cognito'
import { cachedGet } from './offline/cache'
import router from './router'
import { useAuthStore } from './stores/auth'

/**
 * Client del backend (@vitalegi/api-client tramite auth-cognito): header di autenticazione, un solo refresh per piu'
 * 401 contemporanei e, a sessione scaduta, pulizia dello store e pagina "session-expired".
 * `api.json<T>(path, { method, body })` serializza il body in JSON; `text` lo invia come text/plain.
 * Il router e' passato come funzione per evitare l'import circolare router -> store -> api -> router.
 */
const client = createAuthenticatedApiClient(useAuthStore, {
  router: () => router,
  baseUrl: '/api',
})

type JsonOptions = Parameters<typeof client.json>[1]

/**
 * Come il client del kit, ma le GET JSON passano da `cachedGet` (FE-19): l'ultima risposta resta per l'uso offline,
 * in sola lettura. Le scritture vanno sempre al backend (offline le nuove operazioni passano dalla coda).
 */
export const api = {
  fetch: client.fetch,
  json<T>(path: string, options?: JsonOptions): Promise<T> {
    const method = (options?.method ?? 'GET').toUpperCase()
    return method === 'GET'
      ? cachedGet(path, () => client.json<T>(path, options))
      : client.json<T>(path, options)
  },
}
