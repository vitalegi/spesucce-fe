import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import type { Transfer, TransferPage, TransferQuery, TransferRequest } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/transfers`

export const transfersApi = {
  search: (boardId: number, query: TransferQuery = {}) =>
    apiFetchJson<TransferPage>(`${base(boardId)}${queryString(query)}`),
  create: (boardId: number, request: TransferRequest) =>
    apiFetchJson<Transfer>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, transferId: number, request: TransferRequest) =>
    apiFetchJson<Transfer>(`${base(boardId)}/${transferId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, transferId: number) =>
    apiFetchJson<void>(`${base(boardId)}/${transferId}`, { method: 'DELETE' }),
}
