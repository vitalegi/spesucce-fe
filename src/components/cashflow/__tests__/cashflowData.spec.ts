import { describe, it, expect } from 'vitest'
import { cashflowCategoryChart, cashflowChart, withRunningNet } from '../cashflowData'
import { OTHER_COLOR, SERIES } from '@/components/stats/chartData'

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

  describe('given the cashflow of three categories over two months', () => {
    const byCategory = [
      {
        month: '2026-01-01',
        categoryId: 1,
        categoryType: 'EXPENSE' as const,
        income: 0,
        expense: 100,
        net: -100,
      },
      {
        month: '2026-01-01',
        categoryId: 2,
        categoryType: 'EXPENSE' as const,
        income: 0,
        expense: 20,
        net: -20,
      },
      {
        month: '2026-02-01',
        categoryId: 1,
        categoryType: 'EXPENSE' as const,
        income: 0,
        expense: 50,
        net: -50,
      },
      {
        month: '2026-02-01',
        categoryId: 3,
        categoryType: 'EXPENSE' as const,
        income: 0,
        expense: 10,
        net: -10,
      },
      {
        month: '2026-02-01',
        categoryId: 9,
        categoryType: 'INCOME' as const,
        income: 900,
        expense: 0,
        net: 900,
      },
    ]
    const name = (id: number) => `C${id}`

    describe('when the expenses by category chart is built with the two largest', () => {
      it('then each month has a stacked bar with the two categories and the rest in "Altro"', () => {
        const data = cashflowCategoryChart(byCategory, POINTS, name, 2)

        expect(data.labels).toEqual(['gen 2026', 'feb 2026'])
        expect(data.datasets.map((d) => d.label)).toEqual(['C1', 'C2', 'Altro'])
        expect(data.datasets.map((d) => d.data)).toEqual([
          [100, 50],
          [20, 0],
          [0, 10],
        ])
        expect(data.datasets[2]!.backgroundColor).toBe(OTHER_COLOR)
      })
    })
  })
})
