import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import type { Goal, GoalRequest, GoalStatus } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/goals`

export const goalsApi = {
  list: (boardId: number) => apiFetchJson<Goal[]>(base(boardId)),
  create: (boardId: number, request: GoalRequest) =>
    apiFetchJson<Goal>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, goalId: number, request: GoalRequest) =>
    apiFetchJson<Goal>(`${base(boardId)}/${goalId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, goalId: number) =>
    apiFetchJson<void>(`${base(boardId)}/${goalId}`, { method: 'DELETE' }),
  status: (boardId: number, from?: string, to?: string) =>
    apiFetchJson<GoalStatus>(`${base(boardId)}/status${queryString({ from, to })}`),
}
