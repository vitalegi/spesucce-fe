import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import type { Entry, Recurrence, RecurrenceRequest, RecurrenceScope } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/recurrences`

export const recurrencesApi = {
  list: (boardId: number) => apiFetchJson<Recurrence[]>(base(boardId)),
  get: (boardId: number, recurrenceId: number) =>
    apiFetchJson<Recurrence>(`${base(boardId)}/${recurrenceId}`),
  create: (boardId: number, request: RecurrenceRequest) =>
    apiFetchJson<Recurrence>(base(boardId), { method: 'POST', body: request }),
  /** Con scope FUTURE e from la serie si chiude il giorno prima e la risposta e' la nuova serie. */
  update: (
    boardId: number,
    recurrenceId: number,
    request: RecurrenceRequest,
    scope?: RecurrenceScope,
    from?: string,
  ) =>
    apiFetchJson<Recurrence>(`${base(boardId)}/${recurrenceId}${queryString({ scope, from })}`, {
      method: 'PUT',
      body: request,
    }),
  remove: (boardId: number, recurrenceId: number, scope?: RecurrenceScope, from?: string) =>
    apiFetchJson<void>(`${base(boardId)}/${recurrenceId}${queryString({ scope, from })}`, {
      method: 'DELETE',
    }),
  occurrences: (boardId: number, from: string, to: string) =>
    apiFetchJson<Entry[]>(`${base(boardId)}/occurrences${queryString({ from, to })}`),
}
