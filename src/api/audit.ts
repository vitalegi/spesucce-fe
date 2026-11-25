import { apiFetchJson } from '@/apiClient'
import { queryString } from './query'
import type { AuditPage, AuditQuery } from '@/types/api'

export const auditApi = {
  search: (boardId: number, query: AuditQuery = {}) =>
    apiFetchJson<AuditPage>(`/api/boards/${boardId}/audit${queryString(query)}`),
}
