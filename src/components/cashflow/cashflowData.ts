import { SERIES, periodTick, type BarDataset, type ChartData } from '@/components/stats/chartData'
import type { CashflowPoint } from '@/types/api'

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
