import { defineStore } from 'pinia'
import { config } from '@/config'

export interface AuthUser {
  id: number
  sub: string
  username: string | null
}

interface AuthState {
  accessToken: string | null
  idToken: string | null
  user: AuthUser | null
  refreshPromise: Promise<boolean> | null
  refreshIntervalId: ReturnType<typeof setInterval> | null
}

const PROACTIVE_REFRESH_MS = 5 * 60 * 1000

/** Percorso da riaprire dopo il login (es. un link d'invito aperto da anonimo). */
export const POST_LOGIN_REDIRECT_KEY = 'spesucce.postLoginRedirect'

/** Legge e cancella il percorso da riaprire dopo il login. */
export function takePostLoginRedirect(): string | null {
  try {
    const path = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY)
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY)
    return path && path.startsWith('/') ? path : null
  } catch {
    return null
  }
}

function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let str = ''
  for (const b of bytes) str += String.fromCharCode(b)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function generateCodeVerifier(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return base64UrlEncode(array.buffer)
}

async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64UrlEncode(digest)
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    accessToken: null,
    idToken: null,
    user: null,
    refreshPromise: null,
    refreshIntervalId: null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.accessToken || !!config.sandboxUser,
  },

  actions: {
    /** Header di autenticazione per le chiamate al backend. */
    authHeaders(): Record<string, string> {
      if (config.sandboxUser) {
        return { 'X-Sandbox-User': config.sandboxUser }
      }
      return this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}
    },

    async login() {
      const verifier = generateCodeVerifier()
      const challenge = await generateCodeChallenge(verifier)
      sessionStorage.setItem('pkce_verifier', verifier)

      const params = new URLSearchParams({
        response_type: 'code',
        client_id: config.cognitoClientId,
        redirect_uri: config.redirectUri,
        scope: 'openid email',
        code_challenge: challenge,
        code_challenge_method: 'S256',
      })
      window.location.href = `${config.cognitoDomain}/oauth2/authorize?${params}`
    },

    async handleCallback(code: string) {
      const verifier = sessionStorage.getItem('pkce_verifier')
      if (!verifier) throw new Error('PKCE verifier mancante')

      const response = await fetch('/api/auth/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code, codeVerifier: verifier }),
      })
      if (!response.ok) throw new Error('Callback fallito')

      const data = await response.json()
      this.accessToken = data.access_token
      this.idToken = data.id_token
      sessionStorage.removeItem('pkce_verifier')

      await this.fetchMe()
    },

    /** Rigenera l'access token dal cookie di refresh. Chiamate concorrenti condividono la stessa richiesta. */
    async refresh(): Promise<boolean> {
      if (config.sandboxUser) {
        if (!this.user) await this.fetchMe()
        return true
      }
      if (this.refreshPromise) return this.refreshPromise

      this.refreshPromise = (async () => {
        const response = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
        })
        if (!response.ok) return false
        const data = await response.json()
        this.accessToken = data.access_token
        this.idToken = data.id_token
        if (!this.user) await this.fetchMe()
        return true
      })()

      try {
        return await this.refreshPromise
      } finally {
        this.refreshPromise = null
      }
    },

    startProactiveRefresh() {
      this.stopProactiveRefresh()
      this.refreshIntervalId = setInterval(() => {
        if (this.accessToken) void this.refresh()
      }, PROACTIVE_REFRESH_MS)
    },

    stopProactiveRefresh() {
      if (this.refreshIntervalId) {
        clearInterval(this.refreshIntervalId)
        this.refreshIntervalId = null
      }
    },

    /** Logout esplicito: navigazione reale per seguire i redirect backend -> Cognito -> frontend. */
    logout() {
      this.expireSession()
      window.location.href = '/api/auth/logout'
    },

    /** Sessione scaduta: pulizia locale, senza toccare la sessione Cognito. */
    expireSession() {
      this.accessToken = null
      this.idToken = null
      this.user = null
      this.stopProactiveRefresh()
    },

    async fetchMe() {
      const response = await fetch('/api/users/me', { headers: this.authHeaders() })
      if (response.ok) {
        this.user = await response.json()
      }
    },
  },
})
