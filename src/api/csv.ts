import { ApiError } from '@vitalegi/api-client'
import { api } from '@/apiClient'
import type { CsvExportKind, ImportFormat, ImportResult } from '@/types/api'

const base = (boardId: number) => `/api/boards/${boardId}`

export const csvApi = {
  /** Testo CSV dell'export (separatore ";"): serve l'autenticazione, quindi niente link diretto. */
  exportCsv: async (boardId: number, kind: CsvExportKind) => {
    const response = await api.fetch(`${base(boardId)}/export/${kind}`)
    if (!response.ok) throw new ApiError(response.status, null)
    return response.text()
  },
  /** Import atomico: con righe errate il backend risponde 400 con `errors: [{line, message}]`. */
  importText: (boardId: number, format: ImportFormat, text: string) =>
    api.json<ImportResult>(`${base(boardId)}/import/${format}`, { method: 'POST', text }),
}
