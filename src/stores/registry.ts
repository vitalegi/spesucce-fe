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
    accountName: (state) => (id: number) => state.accounts.find((a) => a.id === id)?.name ?? '?',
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
