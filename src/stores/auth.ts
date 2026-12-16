import { defineAuthStore } from '@vitalegi/auth-cognito'
import { loadAuthConfig } from './authConfig'

/** Utente corrente, da GET /api/users/me (creato dal backend al primo accesso). */
export interface AuthUser {
  id: number
  sub: string
  username: string | null
  /** nome scelto dall'utente; se non impostato e' lo username */
  displayName: string | null
}

const config = await loadAuthConfig({
  fetch: (input, init) => fetch(input, init),
  storage: localStorage,
  env: {
    VITE_COGNITO_DOMAIN: import.meta.env.VITE_COGNITO_DOMAIN,
    VITE_COGNITO_CLIENT_ID: import.meta.env.VITE_COGNITO_CLIENT_ID,
  },
})

/**
 * Autenticazione Cognito (Hosted UI + PKCE) da @vitalegi/auth-cognito: token solo in memoria, sessione ripristinata
 * dal cookie di refresh httpOnly del servizio condiviso `auth` (/api/auth/*). Dominio e client id da /api/auth/config.
 */
export const useAuthStore = defineAuthStore<AuthUser>({
  ...config,
  redirectUri: import.meta.env.VITE_REDIRECT_URI ?? `${window.location.origin}/callback`,
  endpoints: { me: '/api/users/me' },
  // Login simulato: SOLO per la sandbox di Claude, insieme al backend avviato col profilo "sandbox"
  sandboxUser: import.meta.env.VITE_SANDBOX_USER || undefined,
  storageKeyPrefix: 'spesucce',
})
