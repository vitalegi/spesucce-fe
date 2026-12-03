import { describe, it, expect, beforeEach } from 'vitest'
import { ApiError } from '@vitalegi/api-client'
import { cachedGet } from '../cache'
import { online, setOnline } from '../network'
import { rememberUser } from '../storage'

describe('cachedGet', () => {
  beforeEach(() => {
    localStorage.clear()
    setOnline(true)
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
  })

  describe('given a response already downloaded once', () => {
    describe('when the same request fails for lack of network', () => {
      it('then the last downloaded response is returned and the app goes offline', async () => {
        await cachedGet('/api/boards', async () => [{ id: 1 }])

        const offline = await cachedGet('/api/boards', async () => {
          throw new TypeError('Failed to fetch')
        })

        expect(offline).toEqual([{ id: 1 }])
        expect(online.value).toBe(false)
      })
    })
  })

  describe('given a request never downloaded', () => {
    describe('when it fails for lack of network', () => {
      it('then the network error is propagated', async () => {
        await expect(
          cachedGet('/api/stats', async () => {
            throw new TypeError('Failed to fetch')
          }),
        ).rejects.toBeInstanceOf(TypeError)
      })
    })
  })

  describe('given a cached response and a working network', () => {
    describe('when the backend answers with an error', () => {
      it('then the error is propagated and the cached copy is not used', async () => {
        await cachedGet('/api/boards', async () => [{ id: 1 }])

        await expect(
          cachedGet('/api/boards', async () => {
            throw new ApiError(404, null)
          }),
        ).rejects.toBeInstanceOf(ApiError)
      })
    })
  })

  describe('given the app was offline', () => {
    describe('when a request succeeds', () => {
      it('then the app is back online', async () => {
        setOnline(false)

        await cachedGet('/api/boards', async () => [])

        expect(online.value).toBe(true)
      })
    })
  })

  describe('given two users on the same device', () => {
    describe('when the second one is offline', () => {
      it('then the data of the first one is not shown', async () => {
        await cachedGet('/api/boards', async () => [{ id: 1 }])
        rememberUser({ id: 2, sub: 'federica', username: 'federica' })

        await expect(
          cachedGet('/api/boards', async () => {
            throw new TypeError('Failed to fetch')
          }),
        ).rejects.toBeInstanceOf(TypeError)
      })
    })
  })
})
