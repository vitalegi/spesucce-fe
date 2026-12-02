import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import EntriesView from '../EntriesView.vue'
import RecurrencesView from '../RecurrencesView.vue'
import { recurrencesApi } from '@/api/recurrences'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { Recurrence } from '@/types/api'

vi.mock('@/api/recurrences', () => ({
  recurrencesApi: {
    list: vi.fn<(b: number) => Promise<Recurrence[]>>(),
    get: vi.fn<(b: number, id: number) => Promise<Recurrence>>(),
  },
}))

const Stub = { template: '<div />' }
/** Dialog della ricorrenza sostituito: si leggono solo le prop con cui viene aperto. */
const DialogStub = {
  name: 'RecurrenceFormDialog',
  props: ['visible', 'recurrence', 'occurrenceDate'],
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
    vi.mocked(recurrencesApi.list).mockReset().mockResolvedValue([])
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/boards/:boardId/entries', name: 'entries', component: Stub },
        { path: '/boards/:boardId/recurrences', name: 'recurrences', component: Stub },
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
})
