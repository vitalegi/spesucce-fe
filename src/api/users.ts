import { api } from '@/apiClient'
import type { AuthUser } from '@/stores/auth'

export const usersApi = {
  /** Nome visualizzato dell'utente corrente; vuoto = torna allo username di Cognito. */
  updateMe: (displayName: string) =>
    api.json<AuthUser>('/api/users/me', { method: 'PUT', body: { displayName } }),
}
