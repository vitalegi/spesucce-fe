import { apiFetchJson } from '@/apiClient'
import type { Board, BoardFeaturesRequest, BoardMember, BoardRequest, Invite } from '@/types/api'

export const boardsApi = {
  list: () => apiFetchJson<Board[]>('/api/boards'),
  get: (boardId: number) => apiFetchJson<Board>(`/api/boards/${boardId}`),
  create: (request: BoardRequest) =>
    apiFetchJson<Board>('/api/boards', { method: 'POST', body: request }),
  update: (boardId: number, request: BoardRequest) =>
    apiFetchJson<Board>(`/api/boards/${boardId}`, { method: 'PUT', body: request }),
  updateFeatures: (boardId: number, request: BoardFeaturesRequest) =>
    apiFetchJson<Board>(`/api/boards/${boardId}/features`, { method: 'PUT', body: request }),
  remove: (boardId: number) => apiFetchJson<void>(`/api/boards/${boardId}`, { method: 'DELETE' }),
  members: (boardId: number) => apiFetchJson<BoardMember[]>(`/api/boards/${boardId}/members`),
  removeMember: (boardId: number, userId: number) =>
    apiFetchJson<void>(`/api/boards/${boardId}/members/${userId}`, { method: 'DELETE' }),
  createInvite: (boardId: number) =>
    apiFetchJson<Invite>(`/api/boards/${boardId}/invites`, { method: 'POST' }),
  acceptInvite: (token: string) =>
    apiFetchJson<Board>(`/api/invites/${encodeURIComponent(token)}/accept`, { method: 'POST' }),
}
