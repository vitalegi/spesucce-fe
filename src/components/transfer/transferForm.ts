import { toIsoDate } from '@/composables/format'
import type { Transfer, TransferRequest } from '@/types/api'

/** Trasferimento salvato (non un'occorrenza di un trasferimento ricorrente): si modifica e si elimina. */
export type SavedTransfer = Transfer & { id: number }

export function isRealTransfer(transfer: Transfer): transfer is SavedTransfer {
  return transfer.id !== null
}

export interface TransferForm {
  date: Date
  fromAccountId: number | null
  toAccountId: number | null
  amount: number | null
  description: string
}

/** Nuovo trasferimento: oggi, in uscita dall'account preferito. */
export function emptyTransferForm(
  favouriteAccountId: number | null,
  today = new Date(),
): TransferForm {
  return {
    date: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    fromAccountId: favouriteAccountId,
    toAccountId: null,
    amount: null,
    description: '',
  }
}

/** Form da un trasferimento salvato o da una richiesta in coda offline (FE-19). */
export function formFromTransfer(
  transfer: Pick<Transfer, 'date' | 'fromAccountId' | 'toAccountId' | 'amount' | 'description'>,
): TransferForm {
  const [y, m, d] = transfer.date.split('-').map(Number)
  return {
    date: new Date(y!, m! - 1, d),
    fromAccountId: transfer.fromAccountId,
    toAccountId: transfer.toAccountId,
    amount: transfer.amount,
    description: transfer.description ?? '',
  }
}

/** Completo se ha due account diversi e un importo positivo. */
export function isComplete(form: TransferForm): boolean {
  return (
    form.fromAccountId !== null &&
    form.toAccountId !== null &&
    form.fromAccountId !== form.toAccountId &&
    form.amount !== null &&
    form.amount > 0
  )
}

export function toRequest(form: TransferForm): TransferRequest {
  if (!isComplete(form)) throw new Error('Trasferimento incompleto')
  const description = form.description.trim()
  return {
    date: toIsoDate(form.date),
    fromAccountId: form.fromAccountId!,
    toAccountId: form.toAccountId!,
    amount: form.amount!,
    description: description || null,
  }
}
