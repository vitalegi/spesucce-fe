import { defineStore } from 'pinia'
import { registryApi } from '@/api/registry'
import type { Account, AccountRequest, Category, CategoryType, Tag } from '@/types/api'

const byName = <T extends { name: string }>(a: T, b: T) =>
  a.name.localeCompare(b.name, 'it', { sensitivity: 'base' })

/** Anagrafiche della board corrente: account, categorie, tag e account preferito dell'utente. */
export const useRegistryStore = defineStore('registry', {
  state: () => ({
    boardId: null as number | null,
    accounts: [] as Account[],
    categories: [] as Category[],
    tags: [] as Tag[],
    favouriteAccountId: null as number | null,
  }),

  getters: {
    categoriesByType: (state) => (type: CategoryType) =>
      state.categories.filter((c) => c.type === type),
    /** Account per un'operazione nuova: esclusi i chiusi, tranne {@code currentId} (valore gia' in uso). */
    usableAccounts:
      (state) =>
      (currentId: number | null = null): Account[] =>
        state.accounts.filter((a) => !a.closedAt || a.id === currentId),
    /** Categorie del tipo per un'operazione nuova: escluse le archiviate, tranne {@code currentId}. */
    usableCategoriesByType:
      (state) =>
      (type: CategoryType, currentId: number | null = null): Category[] =>
        state.categories.filter((c) => c.type === type && (!c.archived || c.id === currentId)),
    accountName: (state) => (id: number) => state.accounts.find((a) => a.id === id)?.name ?? '?',
    /** Tipo della categoria (per i form aperti da una richiesta in coda); uscita se sconosciuta. */
    categoryType: (state) => (id: number) =>
      state.categories.find((c) => c.id === id)?.type ?? ('EXPENSE' as const),
    categoryName: (state) => (id: number) => state.categories.find((c) => c.id === id)?.name ?? '?',
    tagName: (state) => (id: number) => state.tags.find((t) => t.id === id)?.name ?? '?',
  },

  actions: {
    async load(boardId: number) {
      const [accounts, categories, tags, favourite] = await Promise.all([
        registryApi.accounts(boardId),
        registryApi.categories(boardId),
        registryApi.tags(boardId),
        registryApi.favourite(boardId),
      ])
      this.boardId = boardId
      this.accounts = accounts
      this.categories = categories
      this.tags = tags
      this.favouriteAccountId = favourite.accountId
    },

    /** Carica le anagrafiche se la board e' cambiata. */
    async ensureLoaded(boardId: number) {
      if (this.boardId !== boardId) await this.load(boardId)
    },

    requireBoard(): number {
      if (this.boardId === null) throw new Error('Anagrafiche non caricate')
      return this.boardId
    },

    async createAccount(request: AccountRequest) {
      this.accounts = [
        ...this.accounts,
        await registryApi.createAccount(this.requireBoard(), request),
      ].sort(byName)
    },
    async updateAccount(accountId: number, request: AccountRequest) {
      const updated = await registryApi.updateAccount(this.requireBoard(), accountId, request)
      this.accounts = this.accounts.map((a) => (a.id === accountId ? updated : a)).sort(byName)
    },
    async deleteAccount(accountId: number) {
      await registryApi.deleteAccount(this.requireBoard(), accountId)
      this.accounts = this.accounts.filter((a) => a.id !== accountId)
      if (this.favouriteAccountId === accountId) this.favouriteAccountId = null
    },
    async closeAccount(accountId: number, closedAt: string | null) {
      const updated = await registryApi.closeAccount(this.requireBoard(), accountId, closedAt)
      this.accounts = this.accounts.map((a) => (a.id === accountId ? updated : a))
      // il backend toglie l'account chiuso dai preferiti
      if (this.favouriteAccountId === accountId) this.favouriteAccountId = null
    },
    async reopenAccount(accountId: number) {
      const updated = await registryApi.reopenAccount(this.requireBoard(), accountId)
      this.accounts = this.accounts.map((a) => (a.id === accountId ? updated : a))
    },
    async setFavourite(accountId: number | null) {
      this.favouriteAccountId = (
        await registryApi.setFavourite(this.requireBoard(), accountId)
      ).accountId
    },

    async createCategory(name: string, type: CategoryType) {
      const created = await registryApi.createCategory(this.requireBoard(), name, type)
      this.categories = [...this.categories, created].sort(byName)
    },
    async renameCategory(categoryId: number, name: string) {
      const updated = await registryApi.renameCategory(this.requireBoard(), categoryId, name)
      this.categories = this.categories.map((c) => (c.id === categoryId ? updated : c)).sort(byName)
    },
    async archiveCategory(categoryId: number, archived: boolean) {
      const updated = await registryApi.archiveCategory(this.requireBoard(), categoryId, archived)
      this.categories = this.categories.map((c) => (c.id === categoryId ? updated : c))
    },
    async deleteCategory(categoryId: number) {
      await registryApi.deleteCategory(this.requireBoard(), categoryId)
      this.categories = this.categories.filter((c) => c.id !== categoryId)
    },

    async createTag(name: string) {
      this.tags = [...this.tags, await registryApi.createTag(this.requireBoard(), name)].sort(
        byName,
      )
    },
    async renameTag(tagId: number, name: string) {
      const updated = await registryApi.renameTag(this.requireBoard(), tagId, name)
      this.tags = this.tags.map((t) => (t.id === tagId ? updated : t)).sort(byName)
    },
    async deleteTag(tagId: number) {
      await registryApi.deleteTag(this.requireBoard(), tagId)
      this.tags = this.tags.filter((t) => t.id !== tagId)
    },
  },
})
