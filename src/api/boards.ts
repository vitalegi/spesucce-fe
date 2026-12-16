import { api } from '@/apiClient'
import type {
  Board,
  BoardColor,
  BoardFeaturesRequest,
  BoardMember,
  BoardRequest,
  Invite,
} from '@/types/api'

export const boardsApi = {
  list: () => api.json<Board[]>('/api/boards'),
  get: (boardId: number) => api.json<Board>(`/api/boards/${boardId}`),
  create: (request: BoardRequest) =>
    api.json<Board>('/api/boards', { method: 'POST', body: request }),
  update: (boardId: number, request: BoardRequest) =>
    api.json<Board>(`/api/boards/${boardId}`, { method: 'PUT', body: request }),
  updateFeatures: (boardId: number, request: BoardFeaturesRequest) =>
    api.json<Board>(`/api/boards/${boardId}/features`, { method: 'PUT', body: request }),
  updateColor: (boardId: number, color: BoardColor | null) =>
    api.json<Board>(`/api/boards/${boardId}/color`, { method: 'PUT', body: { color } }),
  remove: (boardId: number) => api.json<void>(`/api/boards/${boardId}`, { method: 'DELETE' }),
  members: (boardId: number) => api.json<BoardMember[]>(`/api/boards/${boardId}/members`),
  removeMember: (boardId: number, userId: number) =>
    api.json<void>(`/api/boards/${boardId}/members/${userId}`, { method: 'DELETE' }),
  createInvite: (boardId: number) =>
    api.json<Invite>(`/api/boards/${boardId}/invites`, { method: 'POST' }),
  acceptInvite: (token: string) =>
    api.json<Board>(`/api/invites/${encodeURIComponent(token)}/accept`, { method: 'POST' }),
}
