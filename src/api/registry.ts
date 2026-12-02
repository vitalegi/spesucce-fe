import { apiFetchJson } from '@/apiClient'
import type { Account, AccountRequest, Category, CategoryType, Tag } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}`

/** Anagrafiche della board: account, categorie, tag, account preferito. */
export const registryApi = {
  accounts: (boardId: number) => apiFetchJson<Account[]>(`${base(boardId)}/accounts`),
  createAccount: (boardId: number, request: AccountRequest) =>
    apiFetchJson<Account>(`${base(boardId)}/accounts`, { method: 'POST', body: request }),
  updateAccount: (boardId: number, accountId: number, request: AccountRequest) =>
    apiFetchJson<Account>(`${base(boardId)}/accounts/${accountId}`, {
      method: 'PUT',
      body: request,
    }),
  deleteAccount: (boardId: number, accountId: number) =>
    apiFetchJson<void>(`${base(boardId)}/accounts/${accountId}`, { method: 'DELETE' }),

  closeAccount: (boardId: number, accountId: number, closedAt: string | null) =>
    apiFetchJson<Account>(`${base(boardId)}/accounts/${accountId}/close`, {
      method: 'POST',
      body: { closedAt },
    }),
  reopenAccount: (boardId: number, accountId: number) =>
    apiFetchJson<Account>(`${base(boardId)}/accounts/${accountId}/reopen`, { method: 'POST' }),

  favourite: (boardId: number) =>
    apiFetchJson<{ accountId: number | null }>(`${base(boardId)}/favourite-account`),
  setFavourite: (boardId: number, accountId: number | null) =>
    apiFetchJson<{ accountId: number | null }>(`${base(boardId)}/favourite-account`, {
      method: 'PUT',
      body: { accountId },
    }),

  categories: (boardId: number) => apiFetchJson<Category[]>(`${base(boardId)}/categories`),
  createCategory: (boardId: number, name: string, type: CategoryType) =>
    apiFetchJson<Category>(`${base(boardId)}/categories`, { method: 'POST', body: { name, type } }),
  renameCategory: (boardId: number, categoryId: number, name: string) =>
    apiFetchJson<Category>(`${base(boardId)}/categories/${categoryId}`, {
      method: 'PUT',
      body: { name },
    }),
  deleteCategory: (boardId: number, categoryId: number) =>
    apiFetchJson<void>(`${base(boardId)}/categories/${categoryId}`, { method: 'DELETE' }),

  archiveCategory: (boardId: number, categoryId: number, archived: boolean) =>
    apiFetchJson<Category>(
      `${base(boardId)}/categories/${categoryId}/${archived ? 'archive' : 'restore'}`,
      { method: 'POST' },
    ),

  tags: (boardId: number) => apiFetchJson<Tag[]>(`${base(boardId)}/tags`),
  createTag: (boardId: number, name: string) =>
    apiFetchJson<Tag>(`${base(boardId)}/tags`, { method: 'POST', body: { name } }),
  renameTag: (boardId: number, tagId: number, name: string) =>
    apiFetchJson<Tag>(`${base(boardId)}/tags/${tagId}`, { method: 'PUT', body: { name } }),
  deleteTag: (boardId: number, tagId: number) =>
    apiFetchJson<void>(`${base(boardId)}/tags/${tagId}`, { method: 'DELETE' }),
}
