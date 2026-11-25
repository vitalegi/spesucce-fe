import { describe, it, expect } from 'vitest'
import { cashflowChart, withRunningNet } from '../cashflowData'
import { SERIES } from '@/components/stats/chartData'

const POINTS = [
  { month: '2026-01-01', income: 2000, expense: 150, net: 1850 },
  { month: '2026-02-01', income: 0, expense: 300, net: -300 },
]

describe('cashflow data', () => {
  describe('given monthly cashflow points', () => {
    describe('when the running net is computed', () => {
      it('then each month carries the cumulative net', () => {
        expect(withRunningNet(POINTS).map((p) => p.runningNet)).toEqual([1850, 1550])
      })
    })

    describe('when the chart is built', () => {
      it('then months are labelled and income/expense keep their colors', () => {
        const data = cashflowChart(POINTS)

        expect(data.labels).toEqual(['gen 2026', 'feb 2026'])
        expect(data.datasets.map((d) => d.label)).toEqual(['Entrate', 'Uscite'])
        expect(data.datasets.map((d) => d.backgroundColor)).toEqual([SERIES[0], SERIES[1]])
        expect(data.datasets[1]!.data).toEqual([150, 300])
      })
    })
  })
})
