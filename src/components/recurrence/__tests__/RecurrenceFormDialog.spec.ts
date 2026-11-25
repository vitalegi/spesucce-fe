import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import RecurrenceFormDialog from '../RecurrenceFormDialog.vue'
import { recurrencesApi } from '@/api/recurrences'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { Recurrence, RecurrenceRequest, RecurrenceScope } from '@/types/api'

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
    registry.accounts = [{ id: 2, boardId: 1, name: 'Federica', initialBalance: 0 }]
    registry.categories = [{ id: 5, boardId: 1, name: 'Bollette', type: 'EXPENSE' }]
    registry.favouriteAccountId = 2
    vi.mocked(recurrencesApi.create).mockReset().mockResolvedValue(RECURRENCE)
    vi.mocked(recurrencesApi.update).mockReset().mockResolvedValue(RECURRENCE)
    vi.mocked(recurrencesApi.remove).mockReset().mockResolvedValue()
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
})
