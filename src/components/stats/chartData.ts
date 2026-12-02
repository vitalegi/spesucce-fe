import type {
  AccountBalance,
  AccountTotal,
  CategoryTotal,
  CategoryTrendPoint,
  Granularity,
  TrendPoint,
} from '@/types/api'

/**
 * Palette categorica di riferimento (tema chiaro), validata per daltonismo sulle coppie adiacenti: si assegna in
 * ordine fisso. Oltre l'ottava serie (solo grafici per categoria con "Tutte") si riparte con tonalita' piu' chiare
 * (`seriesColor`).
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

/** Colore della voce "Altro": grigio neutro, distinto da ogni colore della palette. */
export const OTHER_COLOR = '#9ca3af'

/** Etichetta della voce che somma le categorie non mostrate. */
export const OTHER_LABEL = 'Altro'

/** Colore della i-esima serie: la palette, poi di nuovo la palette sempre piu' chiara (alpha esadecimale). */
export function seriesColor(index: number): string {
  const base = SERIES[index % SERIES.length]!
  const round = Math.floor(index / SERIES.length)
  return round === 0 ? base : `${base}${round === 1 ? '99' : '55'}`
}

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

/** Soglia sotto la quale una categoria finisce in "Altro" nella torta delle uscite. */
export const PIE_THRESHOLD = 0.05

export interface PieData {
  labels: string[]
  datasets: [{ data: number[]; backgroundColor: string[]; borderWidth: number }]
  /** percentuale di ogni fetta sul totale delle uscite (una cifra decimale) */
  percentages: number[]
}

/**
 * Torta delle uscite per categoria (FE-26): fette per le categorie che pesano almeno il 5% del totale, dalla
 * maggiore; le altre sommate in "Altro", sempre ultima e grigia.
 */
export function expenseShare(
  totals: CategoryTotal[],
  categoryName: (id: number) => string,
  threshold = PIE_THRESHOLD,
): PieData {
  const expenses = totals
    .filter((t) => t.categoryType === 'EXPENSE' && t.total > 0)
    .sort((a, b) => b.total - a.total)
  const total = expenses.reduce((sum, t) => sum + t.total, 0)
  const slices = expenses.filter((t) => t.total >= total * threshold)
  const other = expenses
    .filter((t) => t.total < total * threshold)
    .reduce((sum, t) => sum + t.total, 0)
  const values = [...slices.map((t) => t.total), ...(other > 0 ? [other] : [])]
  return {
    labels: [...slices.map((t) => categoryName(t.categoryId)), ...(other > 0 ? [OTHER_LABEL] : [])],
    datasets: [
      {
        data: values,
        backgroundColor: [
          ...slices.map((_, i) => seriesColor(i)),
          ...(other > 0 ? [OTHER_COLOR] : []),
        ],
        borderWidth: 1,
      },
    ],
    percentages: values.map((v) => Math.round((v / total) * 1000) / 10),
  }
}

/**
 * Uscite per categoria nel tempo, a barre impilate (FE-27): le `topN` categorie che pesano di piu' sull'intero
 * periodo (null = tutte), le altre sommate in "Altro". Le serie seguono `periods` (tutti i periodi del grafico): il
 * backend restituisce solo quelli con movimenti, gli altri valgono zero.
 */
export function categoryTrend(
  points: CategoryTrendPoint[],
  periods: string[],
  granularity: Granularity,
  categoryName: (id: number) => string,
  topN: number | null,
): ChartData<BarDataset> {
  const expenses = points.filter((p) => p.categoryType === 'EXPENSE' && p.expense > 0)
  const totals = new Map<number, number>()
  for (const p of expenses) totals.set(p.categoryId, (totals.get(p.categoryId) ?? 0) + p.expense)
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  const shown = topN === null ? ranked : ranked.slice(0, topN)
  const hasOther = shown.length < ranked.length
  const index = new Map(periods.map((period, i) => [period, i]))
  const series = (match: (categoryId: number) => boolean) => {
    const data = periods.map(() => 0)
    for (const p of expenses) {
      const i = index.get(p.periodStart)
      if (i !== undefined && match(p.categoryId)) data[i] = data[i]! + p.expense
    }
    return data
  }
  const datasets = shown.map((id, i) =>
    bar(
      categoryName(id),
      series((c) => c === id),
      seriesColor(i),
    ),
  )
  if (hasOther) {
    const visible = new Set(shown)
    datasets.push(
      bar(
        OTHER_LABEL,
        series((c) => !visible.has(c)),
        OTHER_COLOR,
      ),
    )
  }
  return { labels: periods.map((p) => periodTick(p, granularity)), datasets }
}
