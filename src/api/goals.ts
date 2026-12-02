import { api } from '@/apiClient'
import { queryString } from './query'
import type { Goal, GoalRequest, GoalStatus } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}/goals`

export const goalsApi = {
  list: (boardId: number) => api.json<Goal[]>(base(boardId)),
  create: (boardId: number, request: GoalRequest) =>
    api.json<Goal>(base(boardId), { method: 'POST', body: request }),
  update: (boardId: number, goalId: number, request: GoalRequest) =>
    api.json<Goal>(`${base(boardId)}/${goalId}`, { method: 'PUT', body: request }),
  remove: (boardId: number, goalId: number) =>
    api.json<void>(`${base(boardId)}/${goalId}`, { method: 'DELETE' }),
  status: (boardId: number, from?: string, to?: string) =>
    api.json<GoalStatus>(`${base(boardId)}/status${queryString({ from, to })}`),
}
