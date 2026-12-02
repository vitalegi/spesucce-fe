import type { BulkChange } from '@/types/api'

/**
 * Modifica dei tag in blocco: liste vuote omesse, null se non c'e' nulla da applicare o se uno stesso tag e' sia da
 * aggiungere sia da togliere (il backend risponde 400).
 */
export function bulkTagChange(addTagIds: number[], removeTagIds: number[]): BulkChange | null {
  if (addTagIds.length === 0 && removeTagIds.length === 0) return null
  if (addTagIds.some((id) => removeTagIds.includes(id))) return null
  return {
    ...(addTagIds.length > 0 ? { addTagIds } : {}),
    ...(removeTagIds.length > 0 ? { removeTagIds } : {}),
  }
}
