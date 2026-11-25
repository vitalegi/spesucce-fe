import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import { entriesApi } from './entries'
import type { AccountBalance, Granularity, Summary, TrendPoint } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}`

export const statsApi = {
  summary: (boardId: number, from?: string, to?: string) =>
    apiFetchJson<Summary>(`${base(boardId)}/stats/summary${queryString({ from, to })}`),
  balances: (boardId: number, date?: string) =>
    apiFetchJson<AccountBalance[]>(`${base(boardId)}/balances${queryString({ date })}`),
  trend: (boardId: number, from: string, to: string, granularity: Granularity) =>
    apiFetchJson<TrendPoint[]>(
      `${base(boardId)}/stats/trend${queryString({ from, to, granularity })}`,
    ),
  balanceTrend: (boardId: number, from: string, to: string, granularity: Granularity) =>
    apiFetchJson<AccountBalance[]>(
      `${base(boardId)}/stats/balance-trend${queryString({ from, to, granularity })}`,
    ),
  /** Data del primo movimento della board (null se non ce ne sono), per "tutta la storia". */
  firstDate: async (boardId: number) => {
    const page = await entriesApi.search(boardId, { sort: 'date', dir: 'asc', size: 1 })
    return page.items[0]?.date ?? null
  },
}
