import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiFetch, apiFetchJson, ApiError } from '../apiClient'
import { useAuthStore } from '../stores/auth'
import { config } from '@/config'

import { fakeResponse as response, stubFetch } from '@/test/http'

vi.mock('../router', () => ({ default: { push: vi.fn<() => Promise<void>>() } }))

function sentOptions(call = 0): RequestInit {
  return vi.mocked(fetch).mock.calls[call]?.[1] ?? {}
}

function sentHeaders(call = 0): Headers {
  return sentOptions(call).headers as Headers
}

describe('apiClient', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
    config.sandboxUser = undefined
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('given an authenticated user', () => {
    describe('when the API answers 200', () => {
      it('then the access token is sent and no refresh happens', async () => {
        const auth = useAuthStore()
        auth.accessToken = 'valid-token'
        stubFetch().mockResolvedValue(response(200))

        const result = await apiFetch('/api/boards')

        expect(result.status).toBe(200)
        expect(fetch).toHaveBeenCalledTimes(1)
        expect(sentHeaders().get('Authorization')).toBe('Bearer valid-token')
      })
    })

    describe('when the API answers 401 and the refresh succeeds', () => {
      it('then the request is retried with the new token', async () => {
        const auth = useAuthStore()
        auth.accessToken = 'expired-token'
        stubFetch().mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(200))
        vi.spyOn(auth, 'refresh').mockImplementation(async () => {
          auth.accessToken = 'refreshed-token'
          return true
        })

        const result = await apiFetch('/api/boards')

        expect(result.status).toBe(200)
        expect(sentHeaders(1).get('Authorization')).toBe('Bearer refreshed-token')
      })
    })

    describe('when the API answers 401 and the refresh fails', () => {
      it('then the session expires', async () => {
        const auth = useAuthStore()
        auth.accessToken = 'expired-token'
        stubFetch().mockResolvedValue(response(401))
        vi.spyOn(auth, 'refresh').mockResolvedValue(false)

        await expect(apiFetch('/api/boards')).rejects.toThrow('Sessione scaduta')
        expect(auth.isAuthenticated).toBe(false)
      })
    })
  })

  describe('given the sandbox user is configured', () => {
    describe('when a request is sent', () => {
      it('then it carries the sandbox header', async () => {
        config.sandboxUser = 'giorgio'
        stubFetch().mockResolvedValue(response(200))

        await apiFetch('/api/boards')

        expect(sentHeaders().get('X-Sandbox-User')).toBe('giorgio')
      })
    })
  })

  describe('given a JSON request', () => {
    describe('when the API answers with an error status', () => {
      it('then an ApiError with the status is thrown', async () => {
        useAuthStore().accessToken = 'valid-token'
        stubFetch().mockResolvedValue(response(409, { error: 'duplicato' }))

        const call = apiFetchJson('/api/boards', { method: 'POST', body: {} })

        await expect(call).rejects.toBeInstanceOf(ApiError)
        await expect(call).rejects.toMatchObject({ status: 409 })
      })
    })

    describe('when a body is provided', () => {
      it('then it is serialized as JSON', async () => {
        useAuthStore().accessToken = 'valid-token'
        stubFetch().mockResolvedValue(response(201, { id: 1 }))

        const result = await apiFetchJson<{ id: number }>('/api/boards', {
          method: 'POST',
          body: { name: 'Casa' },
        })

        expect(result.id).toBe(1)
        expect(sentOptions().body).toBe('{"name":"Casa"}')
        expect(sentHeaders().get('Content-Type')).toBe('application/json')
      })
    })

    describe('when the API answers 204', () => {
      it('then undefined is returned', async () => {
        useAuthStore().accessToken = 'valid-token'
        stubFetch().mockResolvedValue(response(204))

        const result = await apiFetchJson('/api/boards/1', { method: 'DELETE' })

        expect(result).toBeUndefined()
      })
    })
  })

  describe('given a plain text request', () => {
    describe('when it is sent', () => {
      it('then the text is sent as is with a text/plain content type', async () => {
        useAuthStore().accessToken = 'valid-token'
        stubFetch().mockResolvedValue(response(200))

        await apiFetch('/api/boards/1/import/cosucce', { method: 'POST', text: 'a\tb' })

        expect(sentOptions().body).toBe('a\tb')
        expect(sentHeaders().get('Content-Type')).toBe('text/plain; charset=UTF-8')
      })
    })
  })
})
