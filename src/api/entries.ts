import { apiFetchJson } from '@/apiClient'
import type { Entry, EntryPage, EntryQuery, EntryRequest } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/entries`

/** Query string della ricerca: i tag sono ripetuti (tagIds=1&tagIds=2), i campi vuoti omessi. */
export function entryQueryString(query: EntryQuery): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)))
    else params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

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
