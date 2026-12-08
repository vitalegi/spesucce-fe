import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import EntriesTable from '../EntriesTable.vue'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { BulkChange, Entry, EntryPage, EntryQuery } from '@/types/api'

const confirmRequire = vi.hoisted(() => vi.fn<(options: { accept: () => void }) => void>())
vi.mock('@/composables/confirm', () => ({ useConfirm: () => ({ require: confirmRequire }) }))

vi.mock('@/api/entries', () => ({
  entriesApi: {
    search: vi.fn<(b: number, q: EntryQuery) => Promise<EntryPage>>(),
    remove: vi.fn<(b: number, id: number) => Promise<void>>(),
    bulkDelete: vi.fn<(b: number, ids: number[]) => Promise<{ count: number }>>(),
    bulkUpdate:
      vi.fn<(b: number, ids: number[], change: BulkChange) => Promise<{ count: number }>>(),
  },
}))

function entry(id: number, overrides: Partial<Entry> = {}): Entry {
  return {
    id,
    recurrenceId: null,
    boardId: 1,
    date: '2026-11-20',
    accountId: 1,
    categoryId: 5,
    categoryType: 'EXPENSE',
    amount: 42.5,
    description: 'Esselunga',
    tagIds: [9],
    cashflowMonths: null,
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
    vi.mocked(entriesApi.bulkDelete).mockReset().mockResolvedValue({ count: 2 })
    vi.mocked(entriesApi.bulkUpdate).mockReset().mockResolvedValue({ count: 1 })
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
        expect(text).toContain('Intesa')
        expect(text).toContain('Spesa')
        expect(text).toContain('vacanza')
        expect(text).toMatch(/-42,50\s€/)
        expect(text).toMatch(/1\.500,00\s€/)
      })
    })

    describe('when the compact (mobile) row is rendered', () => {
      it('then it shows description, signed amount and date with category and account', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        const rows = wrapper.findAll('[data-testid="entry-compact"]')
        expect(rows).toHaveLength(2)
        expect(rows[0]!.find('.compact-amount').text()).toMatch(/^-42,50\s€$/)
        expect(rows[0]!.find('.compact-details').text()).toBe('20/11/2026 · Spesa · Intesa')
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
        // il debounce della ricerca non deve scattare durante i test successivi
        wrapper.unmount()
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

  describe('given the filters (FE-23)', () => {
    describe('when the table is shown', () => {
      it('then the search has its own row and tag, account and category share the next one', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        const search = wrapper.get('[data-testid="filters-search"]')
        const row = wrapper.get('[data-testid="filters-row"]')
        expect(search.find('[data-testid="entries-search"]').exists()).toBe(true)
        expect(search.find('[aria-label="Filtra per tag"]').exists()).toBe(false)
        expect(
          row.findAll('[aria-label^="Filtra per"]').map((el) => el.attributes('aria-label')),
        ).toEqual(['Filtra per tag', 'Filtra per account', 'Filtra per categoria'])
      })
    })
  })

  describe('given the category and tag selects', () => {
    describe('when the table is shown', () => {
      it('then they are plain lists without the search field, like the account select', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        const menus = wrapper.findAllComponents({ name: 'SelectMenu' })
        expect(menus.length).toBeGreaterThan(0)
        expect(menus.map((m) => m.props('searchInput'))).toEqual(menus.map(() => false))
      })
    })
  })

  describe('given the mobile sort control (FE-22)', () => {
    describe('when the amount is chosen as sort field', () => {
      it('then the entries are reloaded from the first page sorted by amount, descending', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        wrapper.vm.setSortField('amount')
        await flushPromises()

        expect(entriesApi.search).toHaveBeenLastCalledWith(
          1,
          expect.objectContaining({ page: 0, sort: 'amount', dir: 'desc' }),
        )
        expect(wrapper.vm.mobileSort).toEqual({ field: 'amount', dir: 'desc' })
      })
    })

    describe('when the direction is toggled', () => {
      it('then the same field is sorted the other way', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        wrapper.vm.setSortField('description')
        await flushPromises()

        wrapper.vm.toggleSortDir()
        await flushPromises()

        expect(entriesApi.search).toHaveBeenLastCalledWith(
          1,
          expect.objectContaining({ sort: 'description', dir: 'asc' }),
        )
      })
    })

    describe('when no sort was chosen yet', () => {
      it('then it shows the default order: date, most recent first', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        expect(wrapper.vm.mobileSort).toEqual({ field: 'date', dir: 'desc' })
        expect(wrapper.find('[data-testid="mobile-sort"]').exists()).toBe(true)
      })
    })

    describe('when the order is changed from a column header (desktop)', () => {
      it('then the mobile control shows the same order', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        wrapper.vm.toggleSort('tag')
        await flushPromises()

        expect(wrapper.vm.mobileSort).toEqual({ field: 'tag', dir: 'asc' })
      })
    })
  })

  describe('given selected entries', () => {
    describe('when they are deleted in bulk', () => {
      it('then all of them are deleted, the selection is cleared and the list reloaded', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        vi.mocked(entriesApi.search).mockClear()
        wrapper.vm.selected = [entry(1), entry(2)]

        await wrapper.vm.bulkDelete()
        await flushPromises()

        expect(entriesApi.bulkDelete).toHaveBeenCalledWith(1, [1, 2])
        expect(wrapper.vm.selected).toEqual([])
        expect(entriesApi.search).toHaveBeenCalledTimes(1)
      })
    })

    describe('when the account is changed in bulk', () => {
      it('then only the account of the selected entries is updated', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        wrapper.vm.selected = [entry(1)]

        await wrapper.vm.bulkUpdate({ accountId: 2 })
        await flushPromises()

        expect(entriesApi.bulkUpdate).toHaveBeenCalledWith(1, [1], { accountId: 2 })
        expect(wrapper.vm.selected).toEqual([])
      })
    })

    describe('when tags are added and removed in bulk', () => {
      it('then both changes are sent together for the selected entries', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        wrapper.vm.selected = [entry(1), entry(2)]
        wrapper.vm.bulkAddTagIds = [10]
        wrapper.vm.bulkRemoveTagIds = [9]

        await wrapper.vm.applyBulkTags()
        await flushPromises()

        expect(entriesApi.bulkUpdate).toHaveBeenCalledWith(1, [1, 2], {
          addTagIds: [10],
          removeTagIds: [9],
        })
        expect(wrapper.vm.bulkAddTagIds).toEqual([])
      })
    })

    describe('when the description is set in bulk and confirmed', () => {
      it('then it is asked first and then sent trimmed', async () => {
        confirmRequire.mockClear()
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        wrapper.vm.selected = [entry(1), entry(2)]
        wrapper.vm.bulkDescription = '  spesa del mese '

        wrapper.vm.askBulkDescription()
        expect(entriesApi.bulkUpdate).not.toHaveBeenCalled()
        confirmRequire.mock.calls[0]![0].accept()
        await flushPromises()

        expect(entriesApi.bulkUpdate).toHaveBeenCalledWith(1, [1, 2], {
          description: 'spesa del mese',
        })
      })
    })

    describe('when the bulk operation fails', () => {
      it('then the error is shown and the selection is kept', async () => {
        vi.mocked(entriesApi.bulkDelete).mockRejectedValue(new Error('rete'))
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()
        wrapper.vm.selected = [entry(1)]

        await wrapper.vm.bulkDelete()
        await flushPromises()

        expect(wrapper.text()).toContain('Errore di rete')
        expect(wrapper.vm.selected).toHaveLength(1)
      })
    })
  })

  describe('given an occurrence of a recurrence in the list', () => {
    describe('when the table is shown', () => {
      it('then it is marked as recurring and cannot be deleted', async () => {
        vi.mocked(entriesApi.search).mockResolvedValue({
          items: [entry(1), entry(0, { id: null, recurrenceId: 7, description: 'Affitto' })],
          total: 2,
          page: 0,
          size: 50,
        })
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        expect(wrapper.findAll('[data-testid="recurring-badge"]')).toHaveLength(1)
        expect(wrapper.findAll('button[aria-label="Elimina movimento"]')).toHaveLength(1)
      })
    })
  })

  describe('given an occurrence row', () => {
    describe('when it is clicked', () => {
      it('then its recurrence is opened at the occurrence date instead of the entry form', async () => {
        const wrapper = mountWithApp(EntriesTable, { pinia })
        await flushPromises()

        wrapper.vm.onRowClick(entry(0, { id: null, recurrenceId: 7, date: '2026-12-05' }))
        wrapper.vm.onRowClick(entry(1))

        expect(wrapper.emitted('editOccurrence')).toEqual([[7, '2026-12-05']])
        expect(wrapper.emitted('edit')).toHaveLength(1)
      })
    })
  })
})
