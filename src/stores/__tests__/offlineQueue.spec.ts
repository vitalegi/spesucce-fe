import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '@vitalegi/api-client'
import { useOfflineQueue } from '../offlineQueue'
import { entriesApi } from '@/api/entries'
import { transfersApi } from '@/api/transfers'
import { recurrencesApi } from '@/api/recurrences'
import { online, setOnline } from '@/offline/network'
import { rememberUser } from '@/offline/storage'
import type {
  Entry,
  EntryRequest,
  Recurrence,
  RecurrenceRequest,
  Transfer,
  TransferRequest,
} from '@/types/api'

vi.mock('@/api/entries', () => ({
  entriesApi: { create: vi.fn<(b: number, r: EntryRequest) => Promise<Entry>>() },
}))
vi.mock('@/api/transfers', () => ({
  transfersApi: { create: vi.fn<(b: number, r: TransferRequest) => Promise<Transfer>>() },
}))
vi.mock('@/api/recurrences', () => ({
  recurrencesApi: { create: vi.fn<(b: number, r: RecurrenceRequest) => Promise<Recurrence>>() },
}))

const entry = (description: string): EntryRequest => ({
  date: '2026-12-03',
  accountId: 1,
  categoryId: 5,
  amount: 8.5,
  description,
  tagIds: [],
  cashflowMonths: null,
})
const transfer: TransferRequest = {
  date: '2026-12-03',
  fromAccountId: 1,
  toAccountId: 2,
  amount: 100,
  description: null,
}

describe('offline queue', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    setOnline(true)
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
    vi.mocked(entriesApi.create)
      .mockReset()
      .mockResolvedValue({} as Entry)
    vi.mocked(transfersApi.create)
      .mockReset()
      .mockResolvedValue({} as Transfer)
    vi.mocked(recurrencesApi.create)
      .mockReset()
      .mockResolvedValue({} as Recurrence)
  })

  describe('given operations added offline', () => {
    describe('when the app is reopened', () => {
      it('then they are still in the queue, in order', () => {
        useOfflineQueue().enqueue('entry', 1, entry('caffè'))
        useOfflineQueue().enqueue('transfer', 1, transfer)

        setActivePinia(createPinia())
        const queue = useOfflineQueue()

        expect(queue.items.map((i) => i.kind)).toEqual(['entry', 'transfer'])
        expect(queue.forBoard(1, 'entry')[0]!.request).toMatchObject({ description: 'caffè' })
      })
    })

    describe('when the network is back and they are sent', () => {
      it('then each one is created on its board, in order, and the queue empties', async () => {
        const queue = useOfflineQueue()
        queue.enqueue('entry', 1, entry('caffè'))
        queue.enqueue('transfer', 2, transfer)

        const result = await queue.sync()

        expect(entriesApi.create).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ description: 'caffè' }),
        )
        expect(transfersApi.create).toHaveBeenCalledWith(2, transfer)
        expect(result).toEqual({ sent: 2, failed: 0 })
        expect(queue.items).toEqual([])
      })
    })
  })

  describe('given an operation rejected by the backend (e.g. closed account)', () => {
    describe('when the queue is sent', () => {
      it('then it stays in the queue with the reason and the following ones are sent', async () => {
        vi.mocked(entriesApi.create)
          .mockRejectedValueOnce(new ApiError(409, { error: 'Account chiuso' }))
          .mockResolvedValueOnce({} as Entry)
        const queue = useOfflineQueue()
        queue.enqueue('entry', 1, entry('rifiutato'))
        queue.enqueue('entry', 1, entry('ok'))

        const result = await queue.sync()

        expect(result).toEqual({ sent: 1, failed: 1 })
        expect(queue.items).toHaveLength(1)
        expect(queue.items[0]).toMatchObject({ status: 'error', error: 'Account chiuso' })
      })
    })

    describe('when it is corrected', () => {
      it('then it is sent again with the new data at the next sync', async () => {
        vi.mocked(entriesApi.create).mockRejectedValueOnce(
          new ApiError(409, { error: 'Account chiuso' }),
        )
        const queue = useOfflineQueue()
        queue.enqueue('entry', 1, entry('rifiutato'))
        await queue.sync()

        queue.update(queue.items[0]!.id, { ...entry('corretto'), accountId: 2 })
        await queue.sync()

        expect(entriesApi.create).toHaveBeenLastCalledWith(
          1,
          expect.objectContaining({ accountId: 2 }),
        )
        expect(queue.items).toEqual([])
      })
    })

    describe('when it is discarded', () => {
      it('then it is removed without being sent', async () => {
        const queue = useOfflineQueue()
        queue.enqueue('recurrence', 1, {} as RecurrenceRequest)

        queue.discard(queue.items[0]!.id)
        await queue.sync()

        expect(recurrencesApi.create).not.toHaveBeenCalled()
        expect(queue.items).toEqual([])
      })
    })
  })

  describe('given the network drops again while sending', () => {
    describe('when the queue is sent', () => {
      it('then it stops, keeps the unsent operations as they were and the app is offline', async () => {
        vi.mocked(entriesApi.create)
          .mockResolvedValueOnce({} as Entry)
          .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        const queue = useOfflineQueue()
        queue.enqueue('entry', 1, entry('primo'))
        queue.enqueue('entry', 1, entry('secondo'))
        queue.enqueue('entry', 1, entry('terzo'))

        const result = await queue.sync()

        expect(result).toEqual({ sent: 1, failed: 0 })
        expect(queue.items.map((i) => [i.request, i.status])).toEqual([
          [expect.objectContaining({ description: 'secondo' }), 'pending'],
          [expect.objectContaining({ description: 'terzo' }), 'pending'],
        ])
        expect(online.value).toBe(false)
      })
    })
  })
})
