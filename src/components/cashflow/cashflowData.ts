import {
  SERIES,
  categoryTrend,
  periodTick,
  type BarDataset,
  type ChartData,
} from '@/components/stats/chartData'
import type { CashflowCategoryPoint, CashflowPoint } from '@/types/api'

/** Aggiunge il netto progressivo dall'inizio dell'intervallo. */
export function withRunningNet(
  points: CashflowPoint[],
): (CashflowPoint & { runningNet: number })[] {
  let running = 0
  return points.map((p) => {
    running += p.net
    return { ...p, runningNet: Math.round(running * 1e6) / 1e6 }
  })
}

/** Entrate e uscite mensili del cashflow, con gli stessi colori delle statistiche. */
export function cashflowChart(points: CashflowPoint[]): ChartData<BarDataset> {
  const bar = (label: string, data: number[], color: string): BarDataset => ({
    label,
    data,
    backgroundColor: color,
    borderRadius: 4,
    maxBarThickness: 28,
  })
  return {
    labels: points.map((p) => periodTick(p.month, 'MONTH')),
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

/**
 * Uscite per categoria mese per mese, a barre impilate come "Uscite per categoria nel tempo" delle statistiche: le
 * `topN` categorie che pesano di piu' nell'anno (null = tutte), le altre in "Altro". `months` sono tutti i mesi
 * dell'intervallo (il cashflow per categoria contiene solo quelli con quote).
 */
export function cashflowCategoryChart(
  byCategory: CashflowCategoryPoint[],
  months: CashflowPoint[],
  categoryName: (id: number) => string,
  topN: number | null,
): ChartData<BarDataset> {
  return categoryTrend(
    byCategory.map((p) => ({
      periodStart: p.month,
      categoryId: p.categoryId,
      categoryType: p.categoryType,
      income: p.income,
      expense: p.expense,
    })),
    months.map((m) => m.month),
    'MONTH',
    categoryName,
    topN,
  )
}
