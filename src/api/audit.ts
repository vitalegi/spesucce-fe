import { api } from '@/apiClient'
import { queryString } from './query'
import type { AuditPage, AuditQuery } from '@/types/api'

export const auditApi = {
  search: (boardId: number, query: AuditQuery = {}) =>
    api.json<AuditPage>(`/api/boards/${boardId}/audit${queryString(query)}`),
}
