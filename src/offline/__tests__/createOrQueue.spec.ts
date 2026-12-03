import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '@vitalegi/api-client'
import { createOrQueue } from '../createOrQueue'
import { online, setOnline } from '../network'
import { rememberUser } from '../storage'
import { useOfflineQueue } from '@/stores/offlineQueue'
import type { TransferRequest } from '@/types/api'

const request: TransferRequest = {
  date: '2026-12-03',
  fromAccountId: 1,
  toAccountId: 2,
  amount: 100,
  description: null,
}

describe('createOrQueue', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    setOnline(true)
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
  })

  describe('given no network', () => {
    describe('when a new operation is saved', () => {
      it('then it is queued without trying the backend', async () => {
        setOnline(false)
        const create = vi.fn<() => Promise<unknown>>()

        const outcome = await createOrQueue('transfer', 3, request, create)

        expect(outcome).toBe('queued')
        expect(create).not.toHaveBeenCalled()
        expect(useOfflineQueue().forBoard(3, 'transfer')[0]!.request).toEqual(request)
      })
    })
  })

  describe('given the network drops while saving', () => {
    describe('when the backend cannot be reached', () => {
      it('then the operation is queued and the app goes offline', async () => {
        const create = vi
          .fn<() => Promise<unknown>>()
          .mockRejectedValue(new TypeError('Failed to fetch'))

        const outcome = await createOrQueue('transfer', 3, request, create)

        expect(outcome).toBe('queued')
        expect(useOfflineQueue().pendingCount).toBe(1)
        expect(online.value).toBe(false)
      })
    })
  })

  describe('given the backend rejects the operation', () => {
    describe('when it is saved online', () => {
      it('then the error reaches the form and nothing is queued', async () => {
        const create = vi.fn<() => Promise<unknown>>().mockRejectedValue(new ApiError(409, null))

        await expect(createOrQueue('transfer', 3, request, create)).rejects.toBeInstanceOf(ApiError)
        expect(useOfflineQueue().pendingCount).toBe(0)
      })
    })
  })

  describe('given a queued operation being corrected', () => {
    describe('when it is saved online', () => {
      it('then it is created and leaves the queue', async () => {
        const queue = useOfflineQueue()
        const queued = queue.enqueue('transfer', 3, { ...request, amount: 1 })
        const create = vi.fn<() => Promise<unknown>>().mockResolvedValue({})

        const outcome = await createOrQueue('transfer', 3, request, create, queued.id)

        expect(outcome).toBe('sent')
        expect(queue.items).toEqual([])
      })
    })

    describe('when it is saved offline', () => {
      it('then the queued operation is updated instead of duplicated', async () => {
        const queue = useOfflineQueue()
        const queued = queue.enqueue('transfer', 3, { ...request, amount: 1 })
        setOnline(false)

        await createOrQueue('transfer', 3, request, vi.fn<() => Promise<unknown>>(), queued.id)

        expect(queue.items).toHaveLength(1)
        expect(queue.items[0]!.request).toEqual(request)
      })
    })
  })
})
