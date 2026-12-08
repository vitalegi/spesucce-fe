import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import EntryFormDialog from '../EntryFormDialog.vue'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import { setOnline } from '@/offline/network'
import { rememberUser } from '@/offline/storage'
import { useOfflineQueue } from '@/stores/offlineQueue'
import type { Entry, EntryRequest } from '@/types/api'

vi.mock('@/api/entries', () => ({
  entriesApi: {
    create: vi.fn<(b: number, r: EntryRequest) => Promise<Entry>>(),
    update: vi.fn<(b: number, id: number, r: EntryRequest) => Promise<Entry>>(),
  },
}))

const SAVED: Entry = {
  id: 33,
  boardId: 1,
  date: '2026-11-25',
  accountId: 2,
  categoryId: 5,
  categoryType: 'EXPENSE',
  amount: 10,
  description: null,
  tagIds: [],
  recurrenceId: null,
  cashflowMonths: null,
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

describe('EntryFormDialog', () => {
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
      { id: 1, boardId: 1, name: 'Intesa', initialBalance: 0 },
      { id: 2, boardId: 1, name: 'Contanti', initialBalance: 0 },
    ]
    registry.categories = [{ id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' }]
    registry.favouriteAccountId = 2
    vi.mocked(entriesApi.create).mockReset().mockResolvedValue(SAVED)
    vi.mocked(entriesApi.update).mockReset().mockResolvedValue(SAVED)
  })

  describe('given the category and tag selects', () => {
    describe('when the entry form is shown', () => {
      it('then they are plain lists without the search field, like the account select', async () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: true, entry: null },
        })
        await flushPromises()

        const menus = wrapper.findAllComponents({ name: 'SelectMenu' })
        expect(menus.length).toBeGreaterThan(0)
        expect(menus.map((m) => m.props('searchInput'))).toEqual(menus.map(() => false))
      })
    })
  })

  describe('given a new entry dialog', () => {
    describe('when a complete form is saved', () => {
      it('then the entry is created on the favourite account and the saved event is emitted', async () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: true, entry: null },
        })
        wrapper.vm.form.categoryId = 5
        wrapper.vm.form.amount = 10

        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.create).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ accountId: 2, categoryId: 5, amount: 10 }),
        )
        expect(wrapper.emitted('saved')?.[0]).toEqual([SAVED])
        expect(wrapper.emitted('update:visible')?.[0]).toEqual([false])
      })
    })

    describe('when an incomplete form is saved', () => {
      it('then nothing is sent', async () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: true, entry: null },
        })

        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.create).not.toHaveBeenCalled()
      })
    })
  })

  describe('given an existing entry', () => {
    describe('when the dialog is saved', () => {
      it('then the entry is updated', async () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: true, entry: SAVED },
        })

        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.update).toHaveBeenCalledWith(
          1,
          33,
          expect.objectContaining({ amount: 10 }),
        )
        expect(entriesApi.create).not.toHaveBeenCalled()
      })
    })
  })

  describe('given a closed account and an archived category', () => {
    beforeEach(() => {
      const registry = useRegistryStore()
      registry.accounts[0]!.closedAt = '2026-01-31'
      registry.categories = [
        { id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE', archived: true },
        { id: 6, boardId: 1, name: 'Casa', type: 'EXPENSE', archived: false },
      ]
    })

    describe('when a new entry is inserted', () => {
      it('then they are not offered', () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: true, entry: null },
        })

        expect(wrapper.vm.accountOptions.map((a) => a.id)).toEqual([2])
        expect(wrapper.vm.categories.map((c) => c.id)).toEqual([6])
      })
    })

    describe('when an entry that uses them is edited', () => {
      it('then they are still offered', async () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: false, entry: null },
        })
        await wrapper.setProps({ visible: true, entry: { ...SAVED, accountId: 1, categoryId: 5 } })

        expect(wrapper.vm.accountOptions.map((a) => a.id)).toEqual([1, 2])
        expect(wrapper.vm.categories.map((c) => c.id)).toEqual([5, 6])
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

    describe('when a new entry is saved', () => {
      it('then it is queued for when the network is back and the dialog closes', async () => {
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: true, entry: null },
        })
        wrapper.vm.form.categoryId = 5
        wrapper.vm.form.amount = 8.5

        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.create).not.toHaveBeenCalled()
        expect(useOfflineQueue().forBoard(1, 'entry')[0]!.request).toMatchObject({
          accountId: 2,
          categoryId: 5,
          amount: 8.5,
        })
        expect(wrapper.emitted('queued')).toHaveLength(1)
        expect(wrapper.emitted('update:visible')?.[0]).toEqual([false])
      })
    })
  })

  describe('given an entry rejected at synchronization (FE-19)', () => {
    describe('when it is corrected and saved online', () => {
      it('then the form starts from the queued data, the entry is created and leaves the queue', async () => {
        localStorage.clear()
        rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
        const queued = useOfflineQueue().enqueue('entry', 1, {
          date: '2026-12-01',
          accountId: 1,
          categoryId: 5,
          amount: 12.3,
          description: 'pizza',
          tagIds: [],
          cashflowMonths: null,
        })
        const wrapper = mountWithApp(EntryFormDialog, {
          pinia,
          props: { visible: false, entry: null, queued: null },
        })
        await wrapper.setProps({ visible: true, queued })

        expect(wrapper.vm.form).toMatchObject({
          type: 'EXPENSE',
          amount: 12.3,
          description: 'pizza',
        })
        wrapper.vm.form.accountId = 2
        await wrapper.vm.save()
        await flushPromises()

        expect(entriesApi.create).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ accountId: 2, amount: 12.3 }),
        )
        expect(useOfflineQueue().items).toEqual([])
      })
    })
  })
})
