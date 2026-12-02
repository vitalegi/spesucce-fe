import { defineAuthStore } from '@vitalegi/auth-cognito'

/** Utente corrente, da GET /api/users/me (creato dal backend al primo accesso). */
export interface AuthUser {
  id: number
  sub: string
  username: string | null
}

/**
 * Autenticazione Cognito (Hosted UI + PKCE) da @vitalegi/auth-cognito: token solo in memoria, sessione ripristinata
 * dal cookie di refresh httpOnly del backend. Variabili in .env.local (vedi .env.example).
 */
export const useAuthStore = defineAuthStore<AuthUser>({
  cognitoDomain: import.meta.env.VITE_COGNITO_DOMAIN ?? '',
  clientId: import.meta.env.VITE_COGNITO_CLIENT_ID ?? '',
  redirectUri: import.meta.env.VITE_REDIRECT_URI ?? `${window.location.origin}/callback`,
  endpoints: { me: '/api/users/me' },
  // Login simulato: SOLO per la sandbox di Claude, insieme al backend avviato col profilo "sandbox"
  sandboxUser: import.meta.env.VITE_SANDBOX_USER || undefined,
  storageKeyPrefix: 'spesucce',
})
