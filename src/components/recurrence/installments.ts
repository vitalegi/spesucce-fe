import { toIsoDate } from '@/composables/format'
import type { EntryRequest, Frequency } from '@/types/api'
import type { RecurrenceForm } from './recurrenceForm'

export const MIN_INSTALLMENTS = 2
export const MAX_INSTALLMENTS = 120

/**
 * Divide il totale in rate al centesimo: tutte uguali tranne la prima, che prende il resto
 * (100 € in 3 rate = 33,34 + 33,33 + 33,33). La somma delle rate e' sempre il totale.
 */
export function splitInstallments(total: number, count: number): number[] {
  const cents = Math.round(total * 100)
  const base = Math.floor(cents / count)
  const first = cents - base * (count - 1)
  return [first, ...Array<number>(count - 1).fill(base)].map((c) => c / 100)
}

/**
 * Date delle rate, come le occorrenze delle ricorrenze: ogni settimana, oppure ogni mese lo stesso giorno della prima
 * rata ridotto alla lunghezza del mese (31/01 -> 28/02 -> 31/03).
 */
export function installmentDates(start: Date, frequency: Frequency, count: number): string[] {
  const dates: string[] = []
  for (let n = 0; n < count; n++) {
    if (frequency === 'WEEKLY') {
      dates.push(
        toIsoDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * n)),
      )
    } else {
      const lastDay = new Date(start.getFullYear(), start.getMonth() + n + 1, 0).getDate()
      dates.push(
        toIsoDate(
          new Date(start.getFullYear(), start.getMonth() + n, Math.min(start.getDate(), lastDay)),
        ),
      )
    }
  }
  return dates
}

/** Piano completo: account, categoria, totale positivo, rate tra 2 e 120 e almeno un centesimo per rata. */
export function isInstallmentPlanComplete(form: RecurrenceForm, count: number | null): boolean {
  return (
    form.accountId !== null &&
    form.categoryId !== null &&
    form.amount !== null &&
    count !== null &&
    Number.isInteger(count) &&
    count >= MIN_INSTALLMENTS &&
    count <= MAX_INSTALLMENTS &&
    Math.round(form.amount * 100) >= count
  )
}

/** Un movimento per rata, con la data e l'importo della rata e gli altri campi del form. */
export function installmentRequests(form: RecurrenceForm, count: number): EntryRequest[] {
  if (!isInstallmentPlanComplete(form, count)) throw new Error('Piano a rate incompleto')
  const amounts = splitInstallments(form.amount!, count)
  const description = form.description.trim() || null
  return installmentDates(form.startDate, form.frequency, count).map((date, i) => ({
    date,
    accountId: form.accountId!,
    categoryId: form.categoryId!,
    amount: amounts[i]!,
    description,
    tagIds: [...form.tagIds],
    cashflowMonths: null,
  }))
}
