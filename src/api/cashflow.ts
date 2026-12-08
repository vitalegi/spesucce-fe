import { api } from '@/apiClient'
import { queryString } from './query'
import type { CashflowCategoryPoint, CashflowPoint } from '@/types/api'

export const cashflowApi = {
  monthly: (boardId: number, from: string, to: string) =>
    api.json<CashflowPoint[]>(`/api/boards/${boardId}/cashflow${queryString({ from, to })}`),
  /** Quote mensili per categoria: solo i mesi e le categorie con movimenti. */
  byCategory: (boardId: number, from: string, to: string) =>
    api.json<CashflowCategoryPoint[]>(
      `/api/boards/${boardId}/cashflow${queryString({ from, to, groupBy: 'CATEGORY' })}`,
    ),
}
