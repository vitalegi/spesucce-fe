import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useRegistryStore } from '../registry'
import { registryApi } from '@/api/registry'
import { ApiError } from '@vitalegi/api-client'
import type { Account, Category, Tag } from '@/types/api'

vi.mock('@/api/registry', () => ({
  registryApi: {
    accounts: vi.fn<(b: number) => Promise<Account[]>>(),
    categories: vi.fn<(b: number) => Promise<Category[]>>(),
    tags: vi.fn<(b: number) => Promise<Tag[]>>(),
    favourite: vi.fn<(b: number) => Promise<{ accountId: number | null }>>(),
    createAccount: vi.fn<() => Promise<Account>>(),
    deleteAccount: vi.fn<() => Promise<void>>(),
    setFavourite: vi.fn<() => Promise<{ accountId: number | null }>>(),
    closeAccount: vi.fn<(b: number, a: number, closedAt: string | null) => Promise<Account>>(),
    reopenAccount: vi.fn<(b: number, a: number) => Promise<Account>>(),
    archiveCategory: vi.fn<(b: number, c: number, archived: boolean) => Promise<Category>>(),
  },
}))

const account = (id: number, name: string): Account => ({ id, boardId: 1, name, initialBalance: 0 })

describe('registry store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(registryApi.accounts).mockResolvedValue([account(1, 'Intesa')])
    vi.mocked(registryApi.categories).mockResolvedValue([
      { id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' },
      { id: 6, boardId: 1, name: 'Stipendio', type: 'INCOME' },
    ])
    vi.mocked(registryApi.tags).mockResolvedValue([{ id: 9, boardId: 1, name: 'vacanza' }])
    vi.mocked(registryApi.favourite).mockResolvedValue({ accountId: 1 })
  })

  describe('given a board', () => {
    describe('when its registry is loaded', () => {
      it('then accounts, categories, tags and favourite are available', async () => {
        const store = useRegistryStore()

        await store.load(1)

        expect(registryApi.accounts).toHaveBeenCalledWith(1)
        expect(registryApi.categories).toHaveBeenCalledWith(1)
        expect(registryApi.tags).toHaveBeenCalledWith(1)
        expect(registryApi.favourite).toHaveBeenCalledWith(1)
        expect(store.boardId).toBe(1)
        expect(store.categoriesByType('INCOME').map((c) => c.id)).toEqual([6])
        expect(store.tagName(9)).toBe('vacanza')
        expect(store.accountName(99)).toBe('?')
      })
    })

    describe('when the same board is ensured loaded twice', () => {
      it('then the registry is fetched only once', async () => {
        const store = useRegistryStore()
        vi.mocked(registryApi.accounts).mockClear()

        await store.ensureLoaded(1)
        await store.ensureLoaded(1)

        expect(registryApi.accounts).toHaveBeenCalledTimes(1)
      })
    })

    describe('when an account is created', () => {
      it('then it is added in alphabetical order', async () => {
        vi.mocked(registryApi.createAccount).mockResolvedValue(account(2, 'Contanti'))
        const store = useRegistryStore()
        await store.load(1)

        await store.createAccount({ name: 'Contanti', initialBalance: null })

        expect(store.accounts.map((a) => a.name)).toEqual(['Contanti', 'Intesa'])
      })
    })

    describe('when deleting an account with movements fails', () => {
      it('then the error is propagated and the account stays', async () => {
        vi.mocked(registryApi.deleteAccount).mockRejectedValue(new ApiError(409, null))
        const store = useRegistryStore()
        await store.load(1)

        await expect(store.deleteAccount(1)).rejects.toBeInstanceOf(ApiError)
        expect(store.accounts).toHaveLength(1)
      })
    })

    describe('when the favourite account is changed', () => {
      it('then the new favourite is stored', async () => {
        vi.mocked(registryApi.setFavourite).mockResolvedValue({ accountId: null })
        const store = useRegistryStore()
        await store.load(1)

        await store.setFavourite(null)

        expect(registryApi.setFavourite).toHaveBeenCalledWith(1, null)
        expect(store.favouriteAccountId).toBeNull()
      })
    })
  })

  describe('given a closed account and an archived category', () => {
    beforeEach(() => {
      vi.mocked(registryApi.accounts).mockResolvedValue([
        { ...account(1, 'Intesa'), closedAt: '2026-01-31' },
        account(2, 'Contanti'),
      ])
      vi.mocked(registryApi.categories).mockResolvedValue([
        { id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE', archived: false },
        { id: 7, boardId: 1, name: 'Bollette', type: 'EXPENSE', archived: true },
      ])
    })

    describe('when the options for a new movement are requested', () => {
      it('then closed accounts and archived categories are excluded', async () => {
        const store = useRegistryStore()
        await store.load(1)

        expect(store.usableAccounts().map((a) => a.id)).toEqual([2])
        expect(store.usableCategoriesByType('EXPENSE').map((c) => c.id)).toEqual([5])
      })
    })

    describe('when the options for an existing movement that uses them are requested', () => {
      it('then its current account and category are kept', async () => {
        const store = useRegistryStore()
        await store.load(1)

        expect(store.usableAccounts(1).map((a) => a.id)).toEqual([1, 2])
        expect(store.usableCategoriesByType('EXPENSE', 7).map((c) => c.id)).toEqual([5, 7])
      })
    })
  })

  describe('given the favourite account', () => {
    describe('when it is closed', () => {
      it('then the closing date is stored and the favourite is cleared', async () => {
        vi.mocked(registryApi.closeAccount).mockResolvedValue({
          ...account(1, 'Intesa'),
          closedAt: '2026-01-31',
        })
        const store = useRegistryStore()
        await store.load(1)

        await store.closeAccount(1, '2026-01-31')

        expect(registryApi.closeAccount).toHaveBeenCalledWith(1, 1, '2026-01-31')
        expect(store.accounts[0]!.closedAt).toBe('2026-01-31')
        expect(store.favouriteAccountId).toBeNull()
      })
    })

    describe('when a closed account is reopened', () => {
      it('then it has no closing date anymore', async () => {
        vi.mocked(registryApi.accounts).mockResolvedValue([
          { ...account(1, 'Intesa'), closedAt: '2026-01-31' },
        ])
        vi.mocked(registryApi.reopenAccount).mockResolvedValue({
          ...account(1, 'Intesa'),
          closedAt: null,
        })
        const store = useRegistryStore()
        await store.load(1)

        await store.reopenAccount(1)

        expect(store.accounts[0]!.closedAt).toBeNull()
        expect(store.usableAccounts().map((a) => a.id)).toEqual([1])
      })
    })
  })

  describe('given a category', () => {
    describe('when it is archived', () => {
      it('then it is no longer offered for new movements', async () => {
        vi.mocked(registryApi.archiveCategory).mockResolvedValue({
          id: 5,
          boardId: 1,
          name: 'Spesa',
          type: 'EXPENSE',
          archived: true,
        })
        const store = useRegistryStore()
        await store.load(1)

        await store.archiveCategory(5, true)

        expect(registryApi.archiveCategory).toHaveBeenCalledWith(1, 5, true)
        expect(store.usableCategoriesByType('EXPENSE')).toEqual([])
        expect(store.categoriesByType('EXPENSE').map((c) => c.id)).toEqual([5])
      })
    })
  })
})
