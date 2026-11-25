import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useAuthStore } from '../auth'
import { config } from '@/config'
import { callsTo, fakeResponse, stubFetch } from '@/test/http'

function jsonResponse(body: unknown, ok = true) {
  return fakeResponse(ok ? 200 : 401, body)
}

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
    vi.restoreAllMocks()
    config.sandboxUser = undefined
    vi.stubGlobal('location', { href: '' })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  describe('given an anonymous user', () => {
    describe('when login is requested', () => {
      it('then stores a PKCE verifier and redirects to the Cognito Hosted UI with S256', async () => {
        const auth = useAuthStore()

        await auth.login()

        expect(sessionStorage.getItem('pkce_verifier')).toBeTruthy()
        expect(window.location.href).toContain('/oauth2/authorize?')
        expect(window.location.href).toContain('response_type=code')
        expect(window.location.href).toContain('code_challenge_method=S256')
      })
    })
  })

  describe('given a callback without PKCE verifier', () => {
    describe('when handleCallback is called', () => {
      it('then it fails', async () => {
        const auth = useAuthStore()

        await expect(auth.handleCallback('code')).rejects.toThrow('PKCE verifier mancante')
      })
    })
  })

  describe('given a callback rejected by the backend', () => {
    describe('when handleCallback is called', () => {
      it('then it fails', async () => {
        sessionStorage.setItem('pkce_verifier', 'verifier-123')
        stubFetch().mockResolvedValue(jsonResponse({}, false))
        const auth = useAuthStore()

        await expect(auth.handleCallback('code')).rejects.toThrow('Callback fallito')
      })
    })
  })

  describe('given a valid callback', () => {
    beforeEach(() => {
      sessionStorage.setItem('pkce_verifier', 'verifier-123')
      stubFetch()
        .mockResolvedValueOnce(jsonResponse({ access_token: 'at', id_token: 'it' }))
        .mockResolvedValueOnce(jsonResponse({ id: 7, sub: 'user-1', username: 'giorgio' }))
    })

    describe('when handleCallback is called', () => {
      it('then exchanges code and verifier, stores tokens and loads the user', async () => {
        const auth = useAuthStore()

        await auth.handleCallback('auth-code')

        expect(fetch).toHaveBeenNthCalledWith(
          1,
          '/api/auth/callback',
          expect.objectContaining({
            method: 'POST',
            credentials: 'include',
            body: JSON.stringify({ code: 'auth-code', codeVerifier: 'verifier-123' }),
          }),
        )
        expect(auth.accessToken).toBe('at')
        expect(auth.user?.username).toBe('giorgio')
        expect(auth.isAuthenticated).toBe(true)
        expect(sessionStorage.getItem('pkce_verifier')).toBeNull()
      })
    })
  })

  describe('given a valid refresh cookie', () => {
    beforeEach(() => {
      stubFetch().mockResolvedValue(jsonResponse({ access_token: 'new-at', id_token: 'new-it' }))
    })

    describe('when refresh is called', () => {
      it('then updates the access token and returns true', async () => {
        const auth = useAuthStore()

        const result = await auth.refresh()

        expect(result).toBe(true)
        expect(auth.accessToken).toBe('new-at')
      })
    })

    describe('when refresh is called several times in parallel', () => {
      it('then only one request is sent', async () => {
        const auth = useAuthStore()

        await Promise.all([auth.refresh(), auth.refresh(), auth.refresh()])

        expect(callsTo(vi.mocked(fetch), '/api/auth/refresh')).toHaveLength(1)
      })
    })
  })

  describe('given an invalid refresh cookie', () => {
    describe('when refresh is called', () => {
      it('then returns false and stays anonymous', async () => {
        stubFetch().mockResolvedValue(jsonResponse({}, false))
        const auth = useAuthStore()

        const result = await auth.refresh()

        expect(result).toBe(false)
        expect(auth.isAuthenticated).toBe(false)
      })
    })
  })

  describe('given an authenticated user', () => {
    describe('when logout is requested', () => {
      it('then clears the local state and navigates to the backend logout', () => {
        const auth = useAuthStore()
        auth.accessToken = 'at'
        auth.user = { id: 1, sub: 'u1', username: 'giorgio' }

        auth.logout()

        expect(auth.accessToken).toBeNull()
        expect(auth.user).toBeNull()
        expect(window.location.href).toBe('/api/auth/logout')
      })
    })

    describe('when the session expires', () => {
      it('then clears the local state without navigating', () => {
        const auth = useAuthStore()
        auth.accessToken = 'at'

        auth.expireSession()

        expect(auth.isAuthenticated).toBe(false)
        expect(window.location.href).toBe('')
      })
    })
  })

  describe('given the proactive refresh is started', () => {
    describe('when five minutes pass while authenticated', () => {
      it('then the token is refreshed', async () => {
        vi.useFakeTimers()
        stubFetch().mockResolvedValue(jsonResponse({ access_token: 'new-at', id_token: 'x' }))
        const auth = useAuthStore()
        auth.accessToken = 'at'

        auth.startProactiveRefresh()
        await vi.advanceTimersByTimeAsync(5 * 60 * 1000)
        auth.stopProactiveRefresh()

        expect(fetch).toHaveBeenCalledWith('/api/auth/refresh', expect.anything())
      })
    })
  })

  describe('given the sandbox user is configured', () => {
    beforeEach(() => {
      config.sandboxUser = 'giorgio'
      stubFetch().mockResolvedValue(jsonResponse({ id: 3, sub: 'giorgio', username: 'giorgio' }))
    })

    describe('when refresh is called', () => {
      it('then the user is authenticated without calling Cognito', async () => {
        const auth = useAuthStore()

        const result = await auth.refresh()

        expect(result).toBe(true)
        expect(auth.isAuthenticated).toBe(true)
        expect(fetch).not.toHaveBeenCalledWith('/api/auth/refresh', expect.anything())
      })
    })

    describe('when the auth headers are requested', () => {
      it('then they carry the sandbox user', () => {
        const auth = useAuthStore()

        const headers = auth.authHeaders()

        expect(headers['X-Sandbox-User']).toBe('giorgio')
        expect(headers.Authorization).toBeUndefined()
      })
    })
  })
})
