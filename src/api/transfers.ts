import { api } from '@/apiClient'
import { queryString } from './query'
import type { Transfer, TransferPage, TransferQuery, TransferRequest } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/transfers`

export const transfersApi = {
  search: (boardId: number, query: TransferQuery = {}) =>
    api.json<TransferPage>(`${base(boardId)}${queryString(query)}`),
  create: (boardId: number, request: TransferRequest) =>
    api.json<Transfer>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, transferId: number, request: TransferRequest) =>
    api.json<Transfer>(`${base(boardId)}/${transferId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, transferId: number) =>
    api.json<void>(`${base(boardId)}/${transferId}`, { method: 'DELETE' }),
}
