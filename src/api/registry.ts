import { api } from '@/apiClient'
import type { Account, AccountRequest, Category, CategoryType, Tag } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}`

/** Anagrafiche della board: account, categorie, tag, account preferito. */
export const registryApi = {
  accounts: (boardId: number) => api.json<Account[]>(`${base(boardId)}/accounts`),
  createAccount: (boardId: number, request: AccountRequest) =>
    api.json<Account>(`${base(boardId)}/accounts`, { method: 'POST', body: request }),
  updateAccount: (boardId: number, accountId: number, request: AccountRequest) =>
    api.json<Account>(`${base(boardId)}/accounts/${accountId}`, {
      method: 'PUT',
      body: request,
    }),
  deleteAccount: (boardId: number, accountId: number) =>
    api.json<void>(`${base(boardId)}/accounts/${accountId}`, { method: 'DELETE' }),

  closeAccount: (boardId: number, accountId: number, closedAt: string | null) =>
    api.json<Account>(`${base(boardId)}/accounts/${accountId}/close`, {
      method: 'POST',
      body: { closedAt },
    }),
  reopenAccount: (boardId: number, accountId: number) =>
    api.json<Account>(`${base(boardId)}/accounts/${accountId}/reopen`, { method: 'POST' }),

  favourite: (boardId: number) =>
    api.json<{ accountId: number | null }>(`${base(boardId)}/favourite-account`),
  setFavourite: (boardId: number, accountId: number | null) =>
    api.json<{ accountId: number | null }>(`${base(boardId)}/favourite-account`, {
      method: 'PUT',
      body: { accountId },
    }),

  categories: (boardId: number) => api.json<Category[]>(`${base(boardId)}/categories`),
  createCategory: (boardId: number, name: string, type: CategoryType) =>
    api.json<Category>(`${base(boardId)}/categories`, { method: 'POST', body: { name, type } }),
  renameCategory: (boardId: number, categoryId: number, name: string) =>
    api.json<Category>(`${base(boardId)}/categories/${categoryId}`, {
      method: 'PUT',
      body: { name },
    }),
  deleteCategory: (boardId: number, categoryId: number) =>
    api.json<void>(`${base(boardId)}/categories/${categoryId}`, { method: 'DELETE' }),

  archiveCategory: (boardId: number, categoryId: number, archived: boolean) =>
    api.json<Category>(
      `${base(boardId)}/categories/${categoryId}/${archived ? 'archive' : 'restore'}`,
      { method: 'POST' },
    ),

  tags: (boardId: number) => api.json<Tag[]>(`${base(boardId)}/tags`),
  createTag: (boardId: number, name: string) =>
    api.json<Tag>(`${base(boardId)}/tags`, { method: 'POST', body: { name } }),
  renameTag: (boardId: number, tagId: number, name: string) =>
    api.json<Tag>(`${base(boardId)}/tags/${tagId}`, { method: 'PUT', body: { name } }),
  deleteTag: (boardId: number, tagId: number) =>
    api.json<void>(`${base(boardId)}/tags/${tagId}`, { method: 'DELETE' }),
}
