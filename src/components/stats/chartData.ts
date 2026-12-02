import type {
  AccountBalance,
  AccountTotal,
  CategoryTotal,
  Granularity,
  TrendPoint,
} from '@/types/api'

/**
 * Palette categorica di riferimento (tema chiaro), validata per daltonismo sulle coppie adiacenti: si assegna in
 * ordine fisso, mai ciclica. Oltre l'ottava serie i dati restano nella tabella.
 */
export const SERIES = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
] as const

export interface BarDataset {
  label: string
  data: number[]
  backgroundColor: string
  borderRadius: number
  maxBarThickness: number
}

export interface LineDataset {
  label: string
  data: number[]
  borderColor: string
  backgroundColor: string
  borderWidth: number
  pointRadius: number
  pointHoverRadius: number
  tension: number
}

export interface ChartData<D> {
  labels: string[]
  datasets: D[]
}

const bar = (label: string, data: number[], color: string): BarDataset => ({
  label,
  data,
  backgroundColor: color,
  borderRadius: 4,
  maxBarThickness: 28,
})

/** Etichetta di un periodo dell'asse x secondo la granularita'. */
export function periodTick(isoDate: string, granularity: Granularity): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  switch (granularity) {
    case 'DAY':
      return date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })
    case 'WEEK':
      return `sett. ${date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}`
    case 'MONTH':
      return date.toLocaleDateString('it-IT', { month: 'short', year: 'numeric' })
    case 'YEAR':
      return String(y)
  }
}

/** Uscite per categoria, dalla maggiore: una sola serie, un solo colore (la categoria e' sull'asse). */
export function expenseByCategory(
  totals: CategoryTotal[],
  categoryName: (id: number) => string,
): ChartData<BarDataset> {
  const expenses = totals
    .filter((t) => t.categoryType === 'EXPENSE')
    .sort((a, b) => b.total - a.total)
  return {
    labels: expenses.map((t) => categoryName(t.categoryId)),
    datasets: [
      bar(
        'Uscite',
        expenses.map((t) => t.total),
        SERIES[0],
      ),
    ],
  }
}

/** Entrate e uscite per periodo, colori fissi (Entrate = serie 1, Uscite = serie 2). */
export function incomeExpenseTrend(
  points: TrendPoint[],
  granularity: Granularity,
): ChartData<BarDataset> {
  return {
    labels: points.map((p) => periodTick(p.periodStart, granularity)),
    datasets: [
      bar(
        'Entrate',
        points.map((p) => p.income),
        SERIES[0],
      ),
      bar(
        'Uscite',
        points.map((p) => p.expense),
        SERIES[1],
      ),
    ],
  }
}

/** Saldo di ogni account a fine periodo; il colore segue l'ordine degli account, non il valore. */
export function balanceLines(
  points: AccountBalance[],
  accounts: { id: number; name: string }[],
  granularity: Granularity,
): ChartData<LineDataset> {
  const dates = [...new Set(points.map((p) => p.date))].sort()
  const byKey = new Map(points.map((p) => [`${p.accountId}|${p.date}`, p.balance]))
  return {
    labels: dates.map((d) => periodTick(d, granularity)),
    datasets: accounts.slice(0, SERIES.length).map((account, i) => ({
      label: account.name,
      data: dates.map((d) => byKey.get(`${account.id}|${d}`) ?? 0),
      borderColor: SERIES[i]!,
      backgroundColor: SERIES[i]!,
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 5,
      tension: 0,
    })),
  }
}

/** Account con almeno un movimento (entrata, uscita o trasferimento) nel periodo: gli altri non vanno nei grafici. */
export function accountsWithMovements<A extends { id: number }>(
  accounts: A[],
  totals: AccountTotal[],
): A[] {
  const moved = new Set(
    totals
      .filter(
        (t) => t.income !== 0 || t.expense !== 0 || t.transfersIn !== 0 || t.transfersOut !== 0,
      )
      .map((t) => t.accountId),
  )
  return accounts.filter((a) => moved.has(a.id))
}
