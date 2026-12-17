import { formatDate, toIsoDate } from '@/composables/format'
import type { CategoryType, Frequency, Recurrence, RecurrenceRequest } from '@/types/api'

export interface RecurrenceForm {
  type: CategoryType
  frequency: Frequency
  startDate: Date
  endDate: Date | null
  accountId: number | null
  categoryId: number | null
  amount: number | null
  description: string
  tagIds: number[]
}

export const FREQUENCIES: { label: string; value: Frequency }[] = [
  { label: 'Ogni mese', value: 'MONTHLY' },
  { label: 'Ogni settimana', value: 'WEEKLY' },
]

const parseDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y!, m! - 1, d)
}

/** Nuova ricorrenza: uscita mensile da oggi, senza fine, sull'account preferito. */
export function emptyRecurrenceForm(
  favouriteAccountId: number | null,
  today = new Date(),
): RecurrenceForm {
  return {
    type: 'EXPENSE',
    frequency: 'MONTHLY',
    startDate: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    endDate: null,
    accountId: favouriteAccountId,
    categoryId: null,
    amount: null,
    description: '',
    tagIds: [],
  }
}

/** Form da una ricorrenza salvata o da una richiesta in coda offline (FE-19), con il tipo della sua categoria. */
export function formFromRecurrence(
  recurrence: Pick<
    Recurrence,
    | 'categoryType'
    | 'frequency'
    | 'startDate'
    | 'endDate'
    | 'accountId'
    | 'categoryId'
    | 'amount'
    | 'description'
    | 'tagIds'
  >,
): RecurrenceForm {
  return {
    type: recurrence.categoryType,
    frequency: recurrence.frequency,
    startDate: parseDate(recurrence.startDate),
    endDate: recurrence.endDate ? parseDate(recurrence.endDate) : null,
    accountId: recurrence.accountId,
    categoryId: recurrence.categoryId,
    amount: recurrence.amount,
    description: recurrence.description ?? '',
    tagIds: [...recurrence.tagIds],
  }
}

export function isComplete(form: RecurrenceForm): boolean {
  return (
    form.accountId !== null &&
    form.categoryId !== null &&
    form.amount !== null &&
    form.amount > 0 &&
    (form.endDate === null || form.endDate >= form.startDate)
  )
}

export function toRequest(form: RecurrenceForm): RecurrenceRequest {
  if (!isComplete(form)) throw new Error('Ricorrenza incompleta')
  const description = form.description.trim()
  return {
    frequency: form.frequency,
    startDate: toIsoDate(form.startDate),
    endDate: form.endDate ? toIsoDate(form.endDate) : null,
    accountId: form.accountId!,
    categoryId: form.categoryId!,
    amount: form.amount!,
    description: description || null,
    tagIds: form.tagIds,
  }
}

/** "Ogni mese dal 05/06/2026", "Ogni settimana dal 05/06/2026 al 31/12/2026". */
export function describeRecurrence(
  recurrence: Pick<Recurrence, 'frequency' | 'startDate' | 'endDate'>,
): string {
  const every = recurrence.frequency === 'MONTHLY' ? 'Ogni mese' : 'Ogni settimana'
  const end = recurrence.endDate ? ` al ${formatDate(recurrence.endDate)}` : ''
  return `${every} dal ${formatDate(recurrence.startDate)}${end}`
}
