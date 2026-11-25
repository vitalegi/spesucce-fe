import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import EntriesTable from '../EntriesTable.vue'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { Entry, EntryPage, EntryQuery } from '@/types/api'

vi.mock('@/api/entries', () => ({
  entriesApi: {
    search: vi.fn<(b: number, q: EntryQuery) => Promise<EntryPage>>(),
    remove: vi.fn<(b: number, id: number) => Promise<void>>(),
  },
}))

function entry(id: number, overrides: Partial<Entry> = {}): Entry {
  return {
    id,
    boardId: 1,
    date: '2026-11-20',
    accountId: 1,
    categoryId: 5,
    categoryType: 'EXPENSE',
    amount: 42.5,
    description: 'Esselunga',
    tagIds: [9],
    createdBy: 'g',
    createdAt: '',
    updatedBy: 'g',
    updatedAt: '',
    ...overrides,
  }
}

describe('EntriesTable', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.boardId = 1
    registry.accounts = [{ id: 1, boardId: 1, name: 'Intesa', initialBalance: 0 }]
    registry.categories = [
      { id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' },
      { id: 6, boardId: 1, name: 'Stipendio', type: 'INCOME' },
    ]
    registry.tags = [{ id: 9, boardId: 1, name: 'vacanza' }]
    vi.mocked(entriesApi.search)
      .mockReset()
      .mockResolvedValue({
        items: [
          entry(1),
          entry(2, {
            categoryId: 6,
            categoryType: 'INCOME',
            amount: 1500,
            description: 'Busta',
            tagIds: [],
          }),
        ],
        total: 2,
        page: 0,
        size: 50,
      })
    vi.mocked(entriesApi.remove).mockReset().mockResolvedValue()
  })

  describe('given entries of the board', () => {
    describe('when the table is shown', () => {
      it('then rows show names, tags and signed amounts', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        const text = wrapper.text()
        expect(entriesApi.search).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ page: 0, sort: 'date', dir: 'desc' }),
        )
        expect(text).toContain('Esselunga')
        expect(text).toContain('Intesa')
        expect(text).toContain('Spesa')
        expect(text).toContain('vacanza')
        expect(text).toMatch(/-42,50\s€/)
        expect(text).toMatch(/\+?1500,00\s€/)
      })
    })

    describe('when a search is typed', () => {
      it('then the entries are searched by description', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        wrapper.vm.filters.search = 'busta'
        await wrapper.vm.reload()
        await flushPromises()

        expect(entriesApi.search).toHaveBeenLastCalledWith(
          1,
          expect.objectContaining({ search: 'busta', page: 0 }),
        )
      })
    })

    describe('when an entry is deleted', () => {
      it('then it is removed and the list is reloaded', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        vi.mocked(entriesApi.search).mockClear()

        await wrapper.vm.remove(entry(1))
        await flushPromises()

        expect(entriesApi.remove).toHaveBeenCalledWith(1, 1)
        expect(entriesApi.search).toHaveBeenCalledTimes(1)
      })
    })
  })
})
