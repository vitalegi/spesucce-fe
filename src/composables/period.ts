import { formatDate, toIsoDate } from './format'
import type { Granularity } from '@/types/api'

/** Periodi delle statistiche, come budget-buddy: mese, anno, ultimi 30/90 giorni, tutta la storia. */
export type PeriodKind = 'month' | 'year' | 'last30' | 'last90' | 'all'

/** `anchor`: un giorno qualsiasi del mese/anno, oppure l'ultimo giorno degli ultimi N giorni. */
export interface Period {
  kind: PeriodKind
  anchor: Date
}

export const PERIOD_KINDS: { label: string; value: PeriodKind }[] = [
  { label: 'Mese', value: 'month' },
  { label: 'Anno', value: 'year' },
  { label: '30 gg', value: 'last30' },
  { label: '90 gg', value: 'last90' },
  { label: 'Tutto', value: 'all' },
]

const DAYS: Partial<Record<PeriodKind, number>> = { last30: 30, last90: 90 }

const day = (y: number, m: number, d: number) => new Date(y, m, d)

function bounds(period: Period): { from: Date; to: Date } | null {
  const a = period.anchor
  switch (period.kind) {
    case 'month':
      return {
        from: day(a.getFullYear(), a.getMonth(), 1),
        to: day(a.getFullYear(), a.getMonth() + 1, 0),
      }
    case 'year':
      return { from: day(a.getFullYear(), 0, 1), to: day(a.getFullYear(), 11, 31) }
    case 'last30':
    case 'last90': {
      const to = day(a.getFullYear(), a.getMonth(), a.getDate())
      return { from: day(a.getFullYear(), a.getMonth(), a.getDate() - DAYS[period.kind]! + 1), to }
    }
    case 'all':
      return null
  }
}

/** Intervallo di date ISO inclusivo, null per tutta la storia. */
export function periodRange(period: Period): { from: string; to: string } | null {
  const b = bounds(period)
  return b ? { from: toIsoDate(b.from), to: toIsoDate(b.to) } : null
}

/** Periodo precedente (-1) o successivo (+1) dello stesso tipo. */
export function shiftPeriod(period: Period, step: number): Period {
  const a = period.anchor
  switch (period.kind) {
    case 'month':
      // dal primo del mese: evita i salti (31/03 - 1 mese = 03/03)
      return { ...period, anchor: day(a.getFullYear(), a.getMonth() + step, 1) }
    case 'year':
      return { ...period, anchor: day(a.getFullYear() + step, 0, 1) }
    case 'last30':
    case 'last90':
      return {
        ...period,
        anchor: day(a.getFullYear(), a.getMonth(), a.getDate() + step * DAYS[period.kind]!),
      }
    case 'all':
      return period
  }
}

export function periodLabel(period: Period): string {
  const b = bounds(period)
  switch (period.kind) {
    case 'month':
      return period.anchor.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
    case 'year':
      return String(period.anchor.getFullYear())
    case 'last30':
    case 'last90':
      return `${formatDate(toIsoDate(b!.from))} – ${formatDate(toIsoDate(b!.to))}`
    case 'all':
      return 'Tutto'
  }
}

/** Granularita' dei grafici: giorni per mese e 30 giorni, settimane per 90 giorni, mesi per anno e storia. */
export function granularityOf(period: Period): Granularity {
  switch (period.kind) {
    case 'month':
    case 'last30':
      return 'DAY'
    case 'last90':
      return 'WEEK'
    default:
      return 'MONTH'
  }
}

/**
 * Span che i grafici temporali offrono per un periodo: quelli che danno un numero di punti leggibile, sempre
 * compreso quello di default (`granularityOf`).
 */
export function granularityOptions(kind: PeriodKind): Granularity[] {
  switch (kind) {
    case 'month':
    case 'last30':
      return ['DAY', 'WEEK']
    case 'last90':
      return ['DAY', 'WEEK', 'MONTH']
    case 'year':
      return ['WEEK', 'MONTH']
    case 'all':
      return ['WEEK', 'MONTH', 'YEAR']
  }
}

/** Nome dello span nei menu dei grafici. */
export const GRANULARITY_LABELS: Record<Granularity, string> = {
  DAY: 'Giornaliero',
  WEEK: 'Settimanale',
  MONTH: 'Mensile',
  YEAR: 'Annuale',
}
