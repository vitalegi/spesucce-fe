import { toIsoDate } from '@/composables/format'
import type { Frequency, TransferRecurrence, TransferRecurrenceRequest } from '@/types/api'

export interface TransferRecurrenceForm {
  frequency: Frequency
  startDate: Date
  endDate: Date | null
  fromAccountId: number | null
  toAccountId: number | null
  amount: number | null
  description: string
}

const parseDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y!, m! - 1, d)
}

/** Nuovo trasferimento ricorrente: mensile da oggi, senza fine, in uscita dall'account preferito. */
export function emptyTransferRecurrenceForm(
  favouriteAccountId: number | null,
  today = new Date(),
): TransferRecurrenceForm {
  return {
    frequency: 'MONTHLY',
    startDate: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    endDate: null,
    fromAccountId: favouriteAccountId,
    toAccountId: null,
    amount: null,
    description: '',
  }
}

/** Form da una serie salvata o da una richiesta in coda offline (FE-19). */
export function formFromTransferRecurrence(
  recurrence: Pick<
    TransferRecurrence,
    | 'frequency'
    | 'startDate'
    | 'endDate'
    | 'fromAccountId'
    | 'toAccountId'
    | 'amount'
    | 'description'
  >,
): TransferRecurrenceForm {
  return {
    frequency: recurrence.frequency,
    startDate: parseDate(recurrence.startDate),
    endDate: recurrence.endDate ? parseDate(recurrence.endDate) : null,
    fromAccountId: recurrence.fromAccountId,
    toAccountId: recurrence.toAccountId,
    amount: recurrence.amount,
    description: recurrence.description ?? '',
  }
}

/** Completo con due account diversi, un importo positivo e la fine (se c'e') non prima dell'inizio. */
export function isComplete(form: TransferRecurrenceForm): boolean {
  return (
    form.fromAccountId !== null &&
    form.toAccountId !== null &&
    form.fromAccountId !== form.toAccountId &&
    form.amount !== null &&
    form.amount > 0 &&
    (form.endDate === null || form.endDate >= form.startDate)
  )
}

export function toRequest(form: TransferRecurrenceForm): TransferRecurrenceRequest {
  if (!isComplete(form)) throw new Error('Trasferimento ricorrente incompleto')
  const description = form.description.trim()
  return {
    frequency: form.frequency,
    startDate: toIsoDate(form.startDate),
    endDate: form.endDate ? toIsoDate(form.endDate) : null,
    fromAccountId: form.fromAccountId!,
    toAccountId: form.toAccountId!,
    amount: form.amount!,
    description: description || null,
  }
}
