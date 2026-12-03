import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import OfflineQueuePanel from '../OfflineQueuePanel.vue'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { rememberUser } from '@/offline/storage'
import { mountWithApp } from '@/test/mount'

const confirmRequire = vi.hoisted(() => vi.fn<(options: { accept: () => void }) => void>())
vi.mock('@/composables/confirm', () => ({ useConfirm: () => ({ require: confirmRequire }) }))

describe('OfflineQueuePanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    localStorage.clear()
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
    pinia = createPinia()
    setActivePinia(pinia)
    confirmRequire.mockReset()
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.accounts = [
      { id: 1, boardId: 1, name: 'Intesa', initialBalance: 0 },
      { id: 2, boardId: 1, name: 'Contanti', initialBalance: 0 },
    ]
    registry.categories = [{ id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' }]
    const queue = useOfflineQueue()
    queue.enqueue('entry', 1, {
      date: '2026-12-03',
      accountId: 1,
      categoryId: 5,
      amount: 8.5,
      description: null,
      tagIds: [],
      cashflowMonths: null,
    })
    queue.enqueue('transfer', 1, {
      date: '2026-12-03',
      fromAccountId: 1,
      toAccountId: 2,
      amount: 100,
      description: null,
    })
    queue.enqueue('entry', 2, {
      date: '2026-12-03',
      accountId: 9,
      categoryId: 9,
      amount: 1,
      description: 'altra board',
      tagIds: [],
      cashflowMonths: null,
    })
  })

  describe('given entries queued offline on the current board', () => {
    describe('when the panel of the entries is shown', () => {
      it('then only those entries are listed, with amount, date and state', () => {
        const wrapper = mountWithApp(OfflineQueuePanel, { pinia, props: { kind: 'entry' } })

        const rows = wrapper.findAll('[data-testid="queued-item"]')
        expect(rows).toHaveLength(1)
        expect(rows[0]!.text()).toContain('Spesa')
        expect(rows[0]!.text()).toMatch(/03\/12\/2026/)
        expect(rows[0]!.text()).toMatch(/-8,50\s€/)
        expect(rows[0]!.text()).toContain('Da inviare')
      })
    })
  })

  describe('given a queued transfer rejected by the backend', () => {
    describe('when the panel of the transfers is shown', () => {
      it('then the reason of the rejection is shown', () => {
        const queue = useOfflineQueue()
        const id = queue.forBoard(1, 'transfer')[0]!.id
        queue.items = queue.items.map((i) =>
          i.id === id ? { ...i, status: 'error' as const, error: 'Account chiuso' } : i,
        )

        const wrapper = mountWithApp(OfflineQueuePanel, { pinia, props: { kind: 'transfer' } })

        const row = wrapper.find('[data-testid="queued-item"]')
        expect(row.text()).toContain('Intesa → Contanti')
        expect(row.text()).toContain('Rifiutato: Account chiuso')
      })
    })
  })

  describe('given a queued entry', () => {
    describe('when it is discarded and the user confirms', () => {
      it('then it leaves the queue', async () => {
        const wrapper = mountWithApp(OfflineQueuePanel, { pinia, props: { kind: 'entry' } })

        await wrapper.find('[data-testid="queued-discard"]').trigger('click')
        confirmRequire.mock.calls[0]![0].accept()

        expect(useOfflineQueue().forBoard(1, 'entry')).toEqual([])
      })
    })

    describe('when correct is pressed', () => {
      it('then the queued entry is handed to the view to open its form', async () => {
        const wrapper = mountWithApp(OfflineQueuePanel, { pinia, props: { kind: 'entry' } })

        await wrapper.find('[data-testid="queued-correct"]').trigger('click')

        expect(wrapper.emitted('correct')?.[0]?.[0]).toMatchObject({ kind: 'entry', boardId: 1 })
      })
    })
  })
})
