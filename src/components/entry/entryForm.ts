import { toIsoDate } from '@/composables/format'
import type { Category, CategoryType, Entry, EntryRequest } from '@/types/api'

export interface EntryForm {
  type: CategoryType
  date: Date
  accountId: number | null
  categoryId: number | null
  amount: number | null
  description: string
  tagIds: number[]
  /** null = non spalmata nel cashflow */
  cashflowMonths: number | null
}

/** Nuovo movimento: uscita di oggi sull'account preferito. */
export function emptyForm(favouriteAccountId: number | null, today = new Date()): EntryForm {
  return {
    type: 'EXPENSE',
    date: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    accountId: favouriteAccountId,
    categoryId: null,
    amount: null,
    description: '',
    tagIds: [],
    cashflowMonths: null,
  }
}

/** Form da un movimento salvato o da una richiesta in coda offline (FE-19), con il tipo della sua categoria. */
export function formFromEntry(
  entry: Pick<
    Entry,
    | 'categoryType'
    | 'date'
    | 'accountId'
    | 'categoryId'
    | 'amount'
    | 'description'
    | 'tagIds'
    | 'cashflowMonths'
  >,
): EntryForm {
  const [y, m, d] = entry.date.split('-').map(Number)
  return {
    type: entry.categoryType,
    date: new Date(y!, m! - 1, d),
    accountId: entry.accountId,
    categoryId: entry.categoryId,
    amount: entry.amount,
    description: entry.description ?? '',
    tagIds: [...entry.tagIds],
    cashflowMonths: entry.cashflowMonths,
  }
}

/** Cambia tipo: la categoria resta solo se e' compatibile col nuovo tipo. */
export function withType<F extends { type: CategoryType; categoryId: number | null }>(
  form: F,
  type: CategoryType,
  categories: Category[],
): F {
  const current = categories.find((c) => c.id === form.categoryId)
  return { ...form, type, categoryId: current?.type === type ? form.categoryId : null }
}

export function isComplete(form: EntryForm): boolean {
  return (
    form.accountId !== null &&
    form.categoryId !== null &&
    form.amount !== null &&
    form.amount > 0 &&
    (form.cashflowMonths === null || (form.cashflowMonths >= 2 && form.cashflowMonths <= 120))
  )
}

export function toRequest(form: EntryForm): EntryRequest {
  if (!isComplete(form)) throw new Error('Movimento incompleto')
  const description = form.description.trim()
  return {
    date: toIsoDate(form.date),
    accountId: form.accountId!,
    categoryId: form.categoryId!,
    amount: form.amount!,
    description: description || null,
    tagIds: form.tagIds,
    cashflowMonths: form.cashflowMonths,
  }
}
