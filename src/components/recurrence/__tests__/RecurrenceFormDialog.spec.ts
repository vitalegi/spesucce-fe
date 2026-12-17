import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import RecurrenceFormDialog from '../RecurrenceFormDialog.vue'
import { recurrencesApi } from '@/api/recurrences'
import { transferRecurrencesApi } from '@/api/transferRecurrences'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { inBody, mountWithApp } from '@/test/mount'
import { setOnline } from '@/offline/network'
import { rememberUser } from '@/offline/storage'
import { useOfflineQueue } from '@/stores/offlineQueue'
import type {
  Entry,
  EntryRequest,
  Recurrence,
  RecurrenceRequest,
  RecurrenceScope,
  TransferRecurrence,
  TransferRecurrenceRequest,
} from '@/types/api'

vi.mock('@/api/recurrences', () => ({
  recurrencesApi: {
    create: vi.fn<(b: number, r: RecurrenceRequest) => Promise<Recurrence>>(),
    update:
      vi.fn<
        (
          b: number,
          id: number,
          r: RecurrenceRequest,
          scope?: RecurrenceScope,
          from?: string,
        ) => Promise<Recurrence>
      >(),
    remove:
      vi.fn<(b: number, id: number, scope?: RecurrenceScope, from?: string) => Promise<void>>(),
  },
}))

vi.mock('@/api/transferRecurrences', () => ({
  transferRecurrencesApi: {
    create: vi.fn<(b: number, r: TransferRecurrenceRequest) => Promise<TransferRecurrence>>(),
    update:
      vi.fn<
        (
          b: number,
          id: number,
          r: TransferRecurrenceRequest,
          scope?: RecurrenceScope,
          from?: string,
        ) => Promise<TransferRecurrence>
      >(),
    remove:
      vi.fn<(b: number, id: number, scope?: RecurrenceScope, from?: string) => Promise<void>>(),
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

const RECURRENCE: Recurrence = {
  id: 7,
  boardId: 1,
  frequency: 'MONTHLY',
  startDate: '2026-06-05',
  endDate: null,
  accountId: 2,
  categoryId: 5,
  categoryType: 'EXPENSE',
  amount: 85,
  description: 'luce e gas',
  tagIds: [],
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

vi.mock('@/api/entries', () => ({
  entriesApi: {
    create: vi.fn<(b: number, r: EntryRequest) => Promise<Entry>>(),
    bulkDelete: vi.fn<(b: number, ids: number[]) => Promise<{ count: number }>>(),
  },
}))

function savedEntry(id: number, request: EntryRequest): Entry {
  return {
    id,
    recurrenceId: null,
    boardId: 1,
    categoryType: 'EXPENSE',
    createdBy: 'g',
    createdAt: '',
    updatedBy: 'g',
    updatedAt: '',
    ...request,
  }
}

describe('RecurrenceFormDialog', () => {
  let pinia: Pinia

  beforeEach(() => {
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
    registry.categories = [{ id: 5, boardId: 1, name: 'Bollette', type: 'EXPENSE' }]
    registry.favouriteAccountId = 2
    vi.mocked(recurrencesApi.create).mockReset().mockResolvedValue(RECURRENCE)
    vi.mocked(recurrencesApi.update).mockReset().mockResolvedValue(RECURRENCE)
    vi.mocked(recurrencesApi.remove).mockReset().mockResolvedValue()
    vi.mocked(transferRecurrencesApi.create).mockReset().mockResolvedValue(TRANSFER_RECURRENCE)
    vi.mocked(transferRecurrencesApi.update).mockReset().mockResolvedValue(TRANSFER_RECURRENCE)
    vi.mocked(transferRecurrencesApi.remove).mockReset().mockResolvedValue()
    let nextId = 100
    vi.mocked(entriesApi.create)
      .mockReset()
      .mockImplementation(async (_b, request) => savedEntry(nextId++, request))
    vi.mocked(entriesApi.bulkDelete).mockReset().mockResolvedValue({ count: 0 })
  })

  describe('given the category and tag selects', () => {
    describe('when the recurrence form is shown', () => {
      it('then they are plain lists without the search field, like the account select', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        await flushPromises()

        const menus = wrapper.findAllComponents({ name: 'SelectMenu' })
        expect(menus.length).toBeGreaterThan(0)
        expect(menus.map((m) => m.props('searchInput'))).toEqual(menus.map(() => false))
      })
    })
  })

  describe('given a new recurrence', () => {
    describe('when a complete form is saved', () => {
      it('then the recurrence is created', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        await flushPromises()
        wrapper.vm.form.categoryId = 5
        wrapper.vm.form.amount = 85

        await wrapper.vm.save()
        await flushPromises()

        expect(recurrencesApi.create).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ frequency: 'MONTHLY', accountId: 2, amount: 85 }),
        )
        expect(wrapper.emitted('saved')).toHaveLength(1)
      })
    })
  })

  describe('given a recurrence opened from one of its occurrences', () => {
    describe('when it is saved for this and the future occurrences', () => {
      it('then the update is split from the occurrence date', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: false, recurrence: RECURRENCE, occurrenceDate: '2026-12-05' },
        })
        await wrapper.setProps({ visible: true })
        wrapper.vm.form.amount = 90
        wrapper.vm.scope = 'FUTURE'

        await wrapper.vm.save()
        await flushPromises()

        expect(recurrencesApi.update).toHaveBeenCalledWith(
          1,
          7,
          expect.objectContaining({ amount: 90 }),
          'FUTURE',
          '2026-12-05',
        )
      })
    })

    describe('when the whole series is deleted', () => {
      it('then the recurrence is removed with scope ALL', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: false, recurrence: RECURRENCE, occurrenceDate: '2026-12-05' },
        })
        await wrapper.setProps({ visible: true })

        await wrapper.vm.remove()
        await flushPromises()

        expect(recurrencesApi.remove).toHaveBeenCalledWith(1, 7, 'ALL', '2026-12-05')
        expect(wrapper.emitted('saved')).toHaveLength(1)
      })
    })
  })

  describe('given a new plan of 100 € in 3 monthly installments', () => {
    async function mountPlan() {
      const wrapper = mountWithApp(RecurrenceFormDialog, {
        pinia,
        props: { visible: true, recurrence: null, occurrenceDate: null },
      })
      await flushPromises()
      wrapper.vm.mode = 'INSTALLMENTS'
      wrapper.vm.installments = 3
      wrapper.vm.form.startDate = new Date(2026, 0, 31)
      wrapper.vm.form.categoryId = 5
      wrapper.vm.form.amount = 100
      return wrapper
    }

    describe('when it is saved', () => {
      it('then three entries are created with the remainder on the first and no recurrence', async () => {
        const wrapper = await mountPlan()

        await wrapper.vm.save()
        await flushPromises()

        const created = vi.mocked(entriesApi.create).mock.calls.map(([, r]) => [r.date, r.amount])
        expect(created).toEqual([
          ['2026-01-31', 33.34],
          ['2026-02-28', 33.33],
          ['2026-03-31', 33.33],
        ])
        expect(recurrencesApi.create).not.toHaveBeenCalled()
        expect(wrapper.emitted('saved')).toHaveLength(1)
      })
    })

    describe('when one installment cannot be created', () => {
      it('then the installments already created are deleted and the error is shown', async () => {
        vi.mocked(entriesApi.create)
          .mockImplementationOnce(async (_b, r) => savedEntry(201, r))
          .mockImplementationOnce(async (_b, r) => savedEntry(202, r))
          .mockRejectedValueOnce(new Error('rete'))
        const wrapper = await mountPlan()

        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.bulkDelete).toHaveBeenCalledWith(1, [201, 202])
        expect(wrapper.emitted('saved')).toBeUndefined()
        expect(inBody().text()).toContain('Errore di rete')
      })
    })

    describe('when the preview is shown', () => {
      it('then each installment is listed with its date and amount', async () => {
        await mountPlan()
        await flushPromises()

        const rows = inBody()
          .findAll('[data-testid="installment-preview"] li')
          .map((li) => li.text())
        expect(rows).toHaveLength(3)
        expect(rows[0]).toMatch(/31\/01\/2026.*33,34\s€/)
        expect(rows[2]).toMatch(/31\/03\/2026.*33,33\s€/)
      })
    })
  })

  describe('given a new recurrence switched to transfer', () => {
    describe('when the form is shown', () => {
      it('then it asks for origin and destination instead of category and tags', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        await flushPromises()

        wrapper.vm.kind = 'TRANSFER'
        await flushPromises()

        expect(inBody().find('[data-testid="transfer-accounts"]').exists()).toBe(true)
        expect(inBody().text()).not.toContain('Categoria')
        expect(inBody().text()).not.toContain('Totale a rate')
      })
    })

    describe('when a complete form is saved', () => {
      it('then a transfer recurrence is created from the favourite account', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        await flushPromises()
        wrapper.vm.kind = 'TRANSFER'
        wrapper.vm.transferForm.toAccountId = 3
        wrapper.vm.transferForm.amount = 150

        await wrapper.vm.save()
        await flushPromises()

        expect(transferRecurrencesApi.create).toHaveBeenCalledWith(
          1,
          expect.objectContaining({
            frequency: 'MONTHLY',
            fromAccountId: 2,
            toAccountId: 3,
            amount: 150,
          }),
        )
        expect(recurrencesApi.create).not.toHaveBeenCalled()
        expect(wrapper.emitted('saved')).toHaveLength(1)
      })
    })
  })

  describe('given a transfer recurrence opened from one of its occurrences', () => {
    const open = async () => {
      const wrapper = mountWithApp(RecurrenceFormDialog, {
        pinia,
        props: {
          visible: false,
          recurrence: null,
          transferRecurrence: TRANSFER_RECURRENCE,
          occurrenceDate: '2026-12-05',
        },
      })
      await wrapper.setProps({ visible: true })
      await flushPromises()
      return wrapper
    }

    describe('when the dialog is shown', () => {
      it('then it edits the transfer series without offering to change its kind', async () => {
        const wrapper = await open()

        expect(wrapper.vm.kind).toBe('TRANSFER')
        expect(wrapper.vm.transferForm.toAccountId).toBe(3)
        expect(inBody().find('[data-testid="recurrence-kind"]').exists()).toBe(false)
        expect(inBody().text()).toContain('Modifica trasferimento ricorrente')
      })
    })

    describe('when it is saved for this and the future occurrences', () => {
      it('then the transfer series is split from the occurrence date', async () => {
        const wrapper = await open()
        wrapper.vm.transferForm.amount = 160
        wrapper.vm.scope = 'FUTURE'

        await wrapper.vm.save()
        await flushPromises()

        expect(transferRecurrencesApi.update).toHaveBeenCalledWith(
          1,
          9,
          expect.objectContaining({ amount: 160 }),
          'FUTURE',
          '2026-12-05',
        )
        expect(recurrencesApi.update).not.toHaveBeenCalled()
      })
    })

    describe('when the whole series is deleted', () => {
      it('then the transfer recurrence is removed with scope ALL', async () => {
        const wrapper = await open()

        await wrapper.vm.remove()
        await flushPromises()

        expect(transferRecurrencesApi.remove).toHaveBeenCalledWith(1, 9, 'ALL', '2026-12-05')
        expect(recurrencesApi.remove).not.toHaveBeenCalled()
      })
    })
  })

  describe('given no network (FE-19)', () => {
    beforeEach(() => {
      localStorage.clear()
      rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
      setOnline(false)
      return () => setOnline(true)
    })

    describe('when a new recurrence is saved', () => {
      it('then the recurrence is queued', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        wrapper.vm.form.categoryId = 5
        wrapper.vm.form.amount = 30

        await wrapper.vm.save()
        await flushPromises()

        expect(recurrencesApi.create).not.toHaveBeenCalled()
        expect(useOfflineQueue().forBoard(1, 'recurrence')[0]!.request).toMatchObject({
          frequency: 'MONTHLY',
          amount: 30,
        })
        expect(wrapper.emitted('queued')).toHaveLength(1)
      })
    })

    describe('when a new transfer recurrence is saved', () => {
      it('then the transfer recurrence is queued', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        wrapper.vm.kind = 'TRANSFER'
        wrapper.vm.transferForm.toAccountId = 3
        wrapper.vm.transferForm.amount = 150

        await wrapper.vm.save()
        await flushPromises()

        expect(transferRecurrencesApi.create).not.toHaveBeenCalled()
        expect(useOfflineQueue().forBoard(1, 'transferRecurrence')[0]!.request).toMatchObject({
          fromAccountId: 2,
          toAccountId: 3,
          amount: 150,
        })
        expect(wrapper.emitted('queued')).toHaveLength(1)
      })
    })

    describe('when a plan of 3 installments is saved', () => {
      it('then the three installments are queued as entries', async () => {
        const wrapper = mountWithApp(RecurrenceFormDialog, {
          pinia,
          props: { visible: true, recurrence: null, occurrenceDate: null },
        })
        await flushPromises()
        wrapper.vm.mode = 'INSTALLMENTS'
        wrapper.vm.installments = 3
        wrapper.vm.form.startDate = new Date(2026, 0, 31)
        wrapper.vm.form.categoryId = 5
        wrapper.vm.form.amount = 100

        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.create).not.toHaveBeenCalled()
        expect(
          useOfflineQueue()
            .forBoard(1, 'entry')
            .map((i) => [i.request.date, i.request.amount]),
        ).toEqual([
          ['2026-01-31', 33.34],
          ['2026-02-28', 33.33],
          ['2026-03-31', 33.33],
        ])
      })
    })
  })
})
