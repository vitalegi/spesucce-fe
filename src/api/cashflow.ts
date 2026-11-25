import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import type { CashflowPoint } from '@/types/api'

export const cashflowApi = {
  monthly: (boardId: number, from: string, to: string) =>
    apiFetchJson<CashflowPoint[]>(`/api/boards/${boardId}/cashflow${queryString({ from, to })}`),
}
