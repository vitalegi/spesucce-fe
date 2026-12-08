import { describe, it, expect } from 'vitest'
import {
  OTHER_COLOR,
  accountsWithMovements,
  categoryTrend,
  expenseShare,
  seriesColor,
  balanceLines,
  incomeExpenseTrend,
  SERIES,
} from '../chartData'

describe('chart data', () => {
  describe('given a monthly trend', () => {
    describe('when the income/expense chart is built', () => {
      it('then each period is labelled and income and expense have fixed colors', () => {
        const data = incomeExpenseTrend(
          [
            { periodStart: '2026-10-01', income: 2000, expense: 300 },
            { periodStart: '2026-11-01', income: 0, expense: 150 },
          ],
          'MONTH',
        )

        expect(data.labels).toEqual(['ott 2026', 'nov 2026'])
        expect(data.datasets.map((d) => d.label)).toEqual(['Entrate', 'Uscite'])
        expect(data.datasets[1]!.data).toEqual([300, 150])
        expect(data.datasets.map((d) => d.backgroundColor)).toEqual([SERIES[0], SERIES[1]])
      })
    })
  })

  describe('given balances of two accounts over time', () => {
    describe('when the balance lines are built', () => {
      it('then each account keeps its color by registry order', () => {
        const data = balanceLines(
          [
            { date: '2026-10-31', accountId: 2, balance: 50 },
            { date: '2026-10-31', accountId: 1, balance: 1000 },
            { date: '2026-11-30', accountId: 1, balance: 900 },
            { date: '2026-11-30', accountId: 2, balance: 80 },
          ],
          [
            { id: 1, name: 'Intesa' },
            { id: 2, name: 'Contanti' },
          ],
          'MONTH',
        )

        expect(data.labels).toEqual(['ott 2026', 'nov 2026'])
        expect(data.datasets.map((d) => d.label)).toEqual(['Intesa', 'Contanti'])
        expect(data.datasets[0]!.data).toEqual([1000, 900])
        expect(data.datasets[1]!.borderColor).toBe(SERIES[1])
      })
    })
  })

  describe('given accounts with and without movements in the period', () => {
    describe('when the accounts to chart are chosen', () => {
      it('then only those with income, expenses or transfers are kept, in their order', () => {
        const accounts = [
          { id: 1, name: 'Intesa' },
          { id: 2, name: 'Chiuso' },
          { id: 3, name: 'Contanti' },
          { id: 4, name: 'Mai usato' },
        ]
        const totals = [
          { accountId: 1, income: 0, expense: 10, transfersIn: 0, transfersOut: 0, netExpense: 10 },
          { accountId: 2, income: 0, expense: 0, transfersIn: 0, transfersOut: 0, netExpense: 0 },
          { accountId: 3, income: 0, expense: 0, transfersIn: 5, transfersOut: 0, netExpense: 0 },
        ]

        const charted = accountsWithMovements(accounts, totals)

        expect(charted.map((a) => a.id)).toEqual([1, 3])
      })
    })
  })

  describe('given expenses of eleven categories', () => {
    const totals = [
      ...[600, 300, 100, 90, 80, 70, 60, 50, 30, 15, 5].map((total, i) => ({
        categoryId: i + 1,
        categoryType: 'EXPENSE' as const,
        total,
      })),
      { categoryId: 99, categoryType: 'INCOME' as const, total: 5000 },
    ]
    const name = (id: number) => `C${id}`

    describe('when the pie is built', () => {
      it('then the nine largest are slices, largest first, and the others are summed in "Altro"', () => {
        const pie = expenseShare(totals, name)

        expect(pie.labels).toEqual(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'Altro'])
        expect(pie.datasets[0]!.data).toEqual([600, 300, 100, 90, 80, 70, 60, 50, 30, 20])
        expect(pie.datasets[0]!.backgroundColor.slice(-2)).toEqual([seriesColor(8), OTHER_COLOR])
        expect(pie.percentages.slice(0, 2)).toEqual([42.9, 21.4])
        expect(pie.percentages[9]).toBe(1.4)
      })
    })

    describe('when at most nine categories have expenses, even small ones', () => {
      it('then each is a slice and there is no "Altro"', () => {
        const pie = expenseShare(
          totals
            .slice(0, 9)
            .concat({ ...totals[10]! })
            .slice(1),
          name,
        )

        expect(pie.labels).toEqual(['C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C11'])
        expect(pie.datasets[0]!.data.at(-1)).toBe(5)
      })
    })

    describe('when there are no expenses', () => {
      it('then the pie is empty', () => {
        const pie = expenseShare([totals[11]!], name)

        expect(pie.labels).toEqual([])
        expect(pie.datasets[0]!.data).toEqual([])
      })
    })
  })

  describe('given more series than the colors of the palette', () => {
    describe('when the colors are assigned', () => {
      it('then after the eighth they restart from the first with a lighter shade', () => {
        expect(seriesColor(0)).toBe(SERIES[0])
        expect(seriesColor(8)).toBe(`${SERIES[0]}99`)
        expect(seriesColor(17)).toBe(`${SERIES[1]}55`)
      })
    })
  })

  describe('given expenses by category and period (FE-27)', () => {
    const periods = ['2026-01-01', '2026-02-01', '2026-03-01']
    const point = (periodStart: string, categoryId: number, expense: number) => ({
      periodStart,
      categoryId,
      categoryType: 'EXPENSE' as const,
      income: 0,
      expense,
    })
    const points = [
      point('2026-01-01', 1, 500),
      point('2026-02-01', 1, 500),
      point('2026-01-01', 2, 100),
      point('2026-03-01', 2, 300),
      point('2026-02-01', 3, 50),
      point('2026-03-01', 4, 20),
      {
        periodStart: '2026-01-01',
        categoryId: 9,
        categoryType: 'INCOME' as const,
        income: 2000,
        expense: 0,
      },
    ]
    const names: Record<number, string> = { 1: 'Mutuo', 2: 'Spesa', 3: 'Regali', 4: 'Auto' }
    const name = (id: number) => names[id] ?? '?'

    describe('when only the 2 heaviest categories are shown', () => {
      it('then they are stacked by weight, the others summed in "Altro", missing periods at zero', () => {
        const chart = categoryTrend(points, periods, 'MONTH', name, 2)

        expect(chart.labels).toHaveLength(3)
        expect(chart.datasets.map((d) => d.label)).toEqual(['Mutuo', 'Spesa', 'Altro'])
        expect(chart.datasets.map((d) => d.data)).toEqual([
          [500, 500, 0],
          [100, 0, 300],
          [0, 50, 20],
        ])
        expect(chart.datasets[2]!.backgroundColor).toBe(OTHER_COLOR)
      })
    })

    describe('when all categories are shown', () => {
      it('then each expense category has its own series and there is no "Altro"', () => {
        const chart = categoryTrend(points, periods, 'MONTH', name, null)

        expect(chart.datasets.map((d) => d.label)).toEqual(['Mutuo', 'Spesa', 'Regali', 'Auto'])
      })
    })
  })
})
