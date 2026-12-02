import { createAuthenticatedApiClient } from '@vitalegi/auth-cognito'
import router from './router'
import { useAuthStore } from './stores/auth'

/**
 * Client del backend (@vitalegi/api-client tramite auth-cognito): header di autenticazione, un solo refresh per piu'
 * 401 contemporanei e, a sessione scaduta, pulizia dello store e pagina "session-expired".
 * `api.json<T>(path, { method, body })` serializza il body in JSON; `text` lo invia come text/plain.
 * Il router e' passato come funzione per evitare l'import circolare router -> store -> api -> router.
 */
export const api = createAuthenticatedApiClient(useAuthStore, {
  router: () => router,
  baseUrl: '/api',
})
