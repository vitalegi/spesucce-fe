import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import type { Entry, EntryPage, EntryQuery, EntryRequest } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/entries`

/** Query string della ricerca: i tag sono ripetuti (tagIds=1&tagIds=2), i campi vuoti omessi. */
export const entryQueryString = (query: EntryQuery) => queryString(query)

export const entriesApi = {
  search: (boardId: number, query: EntryQuery = {}) =>
    apiFetchJson<EntryPage>(`${base(boardId)}${entryQueryString(query)}`),
  get: (boardId: number, entryId: number) => apiFetchJson<Entry>(`${base(boardId)}/${entryId}`),
  create: (boardId: number, request: EntryRequest) =>
    apiFetchJson<Entry>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, entryId: number, request: EntryRequest) =>
    apiFetchJson<Entry>(`${base(boardId)}/${entryId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, entryId: number) =>
    apiFetchJson<void>(`${base(boardId)}/${entryId}`, { method: 'DELETE' }),
  bulkDelete: (boardId: number, entryIds: number[]) =>
    apiFetchJson<{ count: number }>(`${base(boardId)}/bulk-delete`, {
      method: 'POST',
      body: { entryIds },
    }),
  bulkUpdate: (
    boardId: number,
    entryIds: number[],
    change: { accountId?: number; categoryId?: number },
  ) =>
    apiFetchJson<{ count: number }>(`${base(boardId)}/bulk-update`, {
      method: 'POST',
      body: { entryIds, ...change },
    }),
}
