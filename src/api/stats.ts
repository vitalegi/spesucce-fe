import { api } from '@/apiClient'
import { queryString } from './query'
import { entriesApi } from './entries'
import type {
  AccountBalance,
  CategoryTrendPoint,
  Granularity,
  Summary,
  TrendPoint,
} from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}`

export const statsApi = {
  summary: (boardId: number, from?: string, to?: string) =>
    api.json<Summary>(`${base(boardId)}/stats/summary${queryString({ from, to })}`),
  balances: (boardId: number, date?: string) =>
    api.json<AccountBalance[]>(`${base(boardId)}/balances${queryString({ date })}`),
  trend: (boardId: number, from: string, to: string, granularity: Granularity) =>
    api.json<TrendPoint[]>(`${base(boardId)}/stats/trend${queryString({ from, to, granularity })}`),
  /** Entrate e uscite per periodo e categoria (solo i periodi con movimenti). */
  categoryTrend: (boardId: number, from: string, to: string, granularity: Granularity) =>
    api.json<CategoryTrendPoint[]>(
      `${base(boardId)}/stats/trend${queryString({ from, to, granularity, groupBy: 'CATEGORY' })}`,
    ),
  balanceTrend: (boardId: number, from: string, to: string, granularity: Granularity) =>
    api.json<AccountBalance[]>(
      `${base(boardId)}/stats/balance-trend${queryString({ from, to, granularity })}`,
    ),
  /** Data del primo movimento della board (null se non ce ne sono), per "tutta la storia". */
  firstDate: async (boardId: number) => {
    const page = await entriesApi.search(boardId, { sort: 'date', dir: 'asc', size: 1 })
    return page.items[0]?.date ?? null
  },
}
