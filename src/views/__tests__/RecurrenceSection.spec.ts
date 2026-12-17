import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import EntriesView from '../EntriesView.vue'
import RecurrencesView from '../RecurrencesView.vue'
import { recurrencesApi } from '@/api/recurrences'
import { transferRecurrencesApi } from '@/api/transferRecurrences'
import TransfersView from '../TransfersView.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { Recurrence, TransferRecurrence } from '@/types/api'

vi.mock('@/api/recurrences', () => ({
  recurrencesApi: {
    list: vi.fn<(b: number) => Promise<Recurrence[]>>(),
    get: vi.fn<(b: number, id: number) => Promise<Recurrence>>(),
  },
}))

vi.mock('@/api/transferRecurrences', () => ({
  transferRecurrencesApi: {
    list: vi.fn<(b: number) => Promise<TransferRecurrence[]>>(),
    get: vi.fn<(b: number, id: number) => Promise<TransferRecurrence>>(),
  },
}))

const TRANSFER_RECURRENCE: TransferRecurrence = {
  id: 9,
  boardId: 1,
  frequency: 'MONTHLY',
  startDate: '2026-06-05',
  endDate: null,
  fromAccountId: 2,
  toAccountId: 3,
  amount: 150,
  description: 'quota casa',
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

const Stub = { template: '<div />' }
/** Tabella dei trasferimenti sostituita: emette l'apertura di un'occorrenza. */
const TransfersTableStub = {
  name: 'TransfersTable',
  emits: ['edit', 'editOccurrence'],
  template: '<div data-testid="table-stub" />',
  methods: { reload: () => undefined },
}
/** Dialog della ricorrenza sostituito: si leggono solo le prop con cui viene aperto. */
const DialogStub = {
  name: 'RecurrenceFormDialog',
  props: ['visible', 'recurrence', 'occurrenceDate', 'transferRecurrence'],
  template: '<div data-testid="dialog-stub" />',
}

describe('Ricorrenze come sezione (FE-25)', () => {
  let pinia: Pinia
  let router: Router

  beforeEach(async () => {
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.boardId = 1
    registry.accounts = [
      { id: 2, boardId: 1, name: 'Federica', initialBalance: 0 },
      { id: 3, boardId: 1, name: 'Giorgio', initialBalance: 0 },
    ]
    vi.mocked(recurrencesApi.list).mockReset().mockResolvedValue([])
    vi.mocked(transferRecurrencesApi.list).mockReset().mockResolvedValue([])
    vi.mocked(transferRecurrencesApi.get).mockReset().mockResolvedValue(TRANSFER_RECURRENCE)
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/boards/:boardId/entries', name: 'entries', component: Stub },
        { path: '/boards/:boardId/recurrences', name: 'recurrences', component: Stub },
        { path: '/boards/:boardId/transfers', name: 'transfers', component: Stub },
      ],
    })
  })

  describe('given the entries view', () => {
    describe('when it is shown', () => {
      it('then it no longer offers a new recurrence nor a link to the recurrences', async () => {
        await router.push('/boards/1/entries')
        const wrapper = mountWithApp(EntriesView, {
          pinia,
          router,
          stubs: { EntriesTable: Stub, EntryFormDialog: Stub, RecurrenceFormDialog: DialogStub },
        })
        await flushPromises()

        expect(wrapper.find('[data-testid="new-entry"]').exists()).toBe(true)
        expect(wrapper.find('[data-testid="new-recurrence"]').exists()).toBe(false)
        expect(wrapper.find('a[href="/boards/1/recurrences"]').exists()).toBe(false)
      })
    })
  })

  describe('given the recurrences view', () => {
    describe('when the new recurrence button is pressed', () => {
      it('then an empty recurrence dialog is opened', async () => {
        await router.push('/boards/1/recurrences')
        const wrapper = mountWithApp(RecurrencesView, {
          pinia,
          router,
          stubs: { RecurrenceFormDialog: DialogStub },
        })
        await flushPromises()

        await wrapper.find('[data-testid="new-recurrence"]').trigger('click')

        const dialog = wrapper.findComponent({ name: 'RecurrenceFormDialog' })
        expect(recurrencesApi.list).toHaveBeenCalledWith(1)
        expect(dialog.props('visible')).toBe(true)
        expect(dialog.props('recurrence')).toBeNull()
      })
    })
  })

  describe('given transfer recurrences of the board', () => {
    beforeEach(() => {
      vi.mocked(transferRecurrencesApi.list).mockResolvedValue([TRANSFER_RECURRENCE])
    })

    describe('when the recurrences view is shown', () => {
      it('then they are listed with origin and destination', async () => {
        await router.push('/boards/1/recurrences')
        const wrapper = mountWithApp(RecurrencesView, {
          pinia,
          router,
          stubs: { RecurrenceFormDialog: DialogStub },
        })
        await flushPromises()

        const table = wrapper.find('[data-testid="transfer-recurrences-table"]')
        expect(transferRecurrencesApi.list).toHaveBeenCalledWith(1)
        expect(table.text()).toContain('Federica → Giorgio')
        expect(table.text()).toContain('quota casa')
      })
    })

    describe('when one of them is opened', () => {
      it('then the dialog edits that transfer series', async () => {
        await router.push('/boards/1/recurrences')
        const wrapper = mountWithApp(RecurrencesView, {
          pinia,
          router,
          stubs: { RecurrenceFormDialog: DialogStub },
        })
        await flushPromises()

        await wrapper.find('[data-testid="transfer-recurrences-table"] tbody tr').trigger('click')

        const dialog = wrapper.findComponent({ name: 'RecurrenceFormDialog' })
        expect(dialog.props('visible')).toBe(true)
        expect(dialog.props('transferRecurrence')).toEqual(TRANSFER_RECURRENCE)
        expect(dialog.props('recurrence')).toBeNull()
      })
    })
  })

  describe('given the transfers view', () => {
    describe('when an occurrence of a transfer recurrence is opened', () => {
      it('then its series is loaded and opened with the occurrence date', async () => {
        await router.push('/boards/1/transfers')
        const wrapper = mountWithApp(TransfersView, {
          pinia,
          router,
          stubs: {
            TransfersTable: TransfersTableStub,
            TransferFormDialog: Stub,
            RecurrenceFormDialog: DialogStub,
          },
        })
        await flushPromises()

        wrapper
          .findComponent({ name: 'TransfersTable' })
          .vm.$emit('editOccurrence', 9, '2026-12-05')
        await flushPromises()

        const dialog = wrapper.findComponent({ name: 'RecurrenceFormDialog' })
        expect(transferRecurrencesApi.get).toHaveBeenCalledWith(1, 9)
        expect(dialog.props('visible')).toBe(true)
        expect(dialog.props('transferRecurrence')).toEqual(TRANSFER_RECURRENCE)
        expect(dialog.props('occurrenceDate')).toBe('2026-12-05')
      })
    })
  })
})
