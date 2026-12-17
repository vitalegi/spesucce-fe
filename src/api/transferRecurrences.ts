import { api } from '@/apiClient'
import { queryString } from './query'
import type { RecurrenceScope, TransferRecurrence, TransferRecurrenceRequest } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/transfer-recurrences`

export const transferRecurrencesApi = {
  list: (boardId: number) => api.json<TransferRecurrence[]>(base(boardId)),
  get: (boardId: number, recurrenceId: number) =>
    api.json<TransferRecurrence>(`${base(boardId)}/${recurrenceId}`),
  create: (boardId: number, request: TransferRecurrenceRequest) =>
    api.json<TransferRecurrence>(base(boardId), { method: 'POST', body: request }),
  /** Con scope FUTURE e from la serie si chiude il giorno prima e la risposta e' la nuova serie. */
  update: (
    boardId: number,
    recurrenceId: number,
    request: TransferRecurrenceRequest,
    scope?: RecurrenceScope,
    from?: string,
  ) =>
    api.json<TransferRecurrence>(
      `${base(boardId)}/${recurrenceId}${queryString({ scope, from })}`,
      { method: 'PUT', body: request },
    ),
  remove: (boardId: number, recurrenceId: number, scope?: RecurrenceScope, from?: string) =>
    api.json<void>(`${base(boardId)}/${recurrenceId}${queryString({ scope, from })}`, {
      method: 'DELETE',
    }),
}
