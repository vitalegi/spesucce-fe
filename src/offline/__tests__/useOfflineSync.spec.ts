import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { useOfflineSync } from '../useOfflineSync'
import { setOnline } from '../network'
import { rememberUser } from '../storage'
import { useAuthStore } from '@/stores/auth'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { transfersApi } from '@/api/transfers'
import type { Transfer, TransferRequest } from '@/types/api'

vi.mock('@/api/transfers', () => ({
  transfersApi: { create: vi.fn<(b: number, r: TransferRequest) => Promise<Transfer>>() },
}))

describe('useOfflineSync', () => {
  beforeEach(() => {
    localStorage.clear()
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
    setActivePinia(createPinia())
    vi.mocked(transfersApi.create)
      .mockReset()
      .mockResolvedValue({} as Transfer)
  })

  function start() {
    const scope = effectScope()
    scope.run(() => useOfflineSync())
    return scope
  }

  describe('given operations queued offline and an active session', () => {
    describe('when the network comes back', () => {
      it('then the queue is sent and the result reported', async () => {
        setOnline(false)
        useAuthStore().accessToken = 'token'
        const queue = useOfflineQueue()
        queue.enqueue('transfer', 4, { amount: 10 } as TransferRequest)
        const results: { sent: number; failed: number }[] = []
        const scope = effectScope()
        scope.run(() => useOfflineSync((r) => results.push(r)))

        setOnline(true)
        await flushPromises()

        expect(transfersApi.create).toHaveBeenCalledWith(4, { amount: 10 })
        expect(queue.items).toEqual([])
        expect(results).toEqual([{ sent: 1, failed: 0 }])
        scope.stop()
      })
    })
  })

  describe('given the app opened offline with the last user', () => {
    describe('when the network comes back', () => {
      it('then the session is restored from the refresh cookie before sending', async () => {
        setOnline(false)
        const auth = useAuthStore()
        const refresh = vi.spyOn(auth, 'refresh').mockResolvedValue(false)
        const scope = start()

        setOnline(true)
        await nextTick()

        expect(refresh).toHaveBeenCalledOnce()
        scope.stop()
      })
    })
  })

  describe('given an empty queue', () => {
    describe('when the network comes back with a session', () => {
      it('then nothing is sent', async () => {
        setOnline(false)
        useAuthStore().accessToken = 'token'
        const results: unknown[] = []
        const scope = effectScope()
        scope.run(() => useOfflineSync((r) => results.push(r)))

        setOnline(true)
        await flushPromises()

        expect(results).toEqual([])
        scope.stop()
      })
    })
  })
})
