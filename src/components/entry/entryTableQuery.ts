import type { CategoryType, EntryQuery, EntrySortField } from '@/types/api'

/** Stato della DataTable in modalita' lazy (paginazione e ordinamento lato server). */
export interface TableState {
  first: number
  rows: number
  sortField?: string | null
  sortOrder?: number | null
}

export interface EntryFilters {
  search: string
  tagIds: number[]
  accountId: number | null
  categoryId: number | null
}

const SORTABLE: EntrySortField[] = ['date', 'amount', 'description', 'tag']

export function emptyFilters(): EntryFilters {
  return { search: '', tagIds: [], accountId: null, categoryId: null }
}

/** Converte stato della tabella e filtri nella query delle API. Default: piu' recenti prima. */
export function toEntryQuery(state: TableState, filters: EntryFilters): EntryQuery {
  const field = SORTABLE.find((f) => f === state.sortField)
  const search = filters.search.trim()
  return {
    page: Math.floor(state.first / state.rows),
    size: state.rows,
    sort: field ?? 'date',
    dir: field ? (state.sortOrder === 1 ? 'asc' : 'desc') : 'desc',
    search: search || undefined,
    tagIds: filters.tagIds.length > 0 ? filters.tagIds : undefined,
    accountId: filters.accountId ?? undefined,
    categoryId: filters.categoryId ?? undefined,
  }
}

/** Importo con segno: le uscite sono negative. */
export function signedAmount(entry: { amount: number; categoryType: CategoryType }): number {
  return entry.categoryType === 'EXPENSE' ? -entry.amount : entry.amount
}

/** Le occorrenze delle ricorrenze non sono entry salvate: niente selezione, eliminazione o modifica diretta. */
export function isRealEntry<T extends { id: number | null }>(
  entry: T,
): entry is T & { id: number } {
  return entry.id !== null
}

/** Chiave di riga: id della entry, oppure ricorrenza + data per le occorrenze. */
export function rowKey(entry: { id: number | null; recurrenceId: number | null; date: string }) {
  return entry.id !== null ? `e${entry.id}` : `r${entry.recurrenceId}-${entry.date}`
}
