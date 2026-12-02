import { describe, it, expect } from 'vitest'
import {
  accountsWithMovements,
  balanceLines,
  expenseByCategory,
  incomeExpenseTrend,
  SERIES,
} from '../chartData'

describe('chart data', () => {
  describe('given totals by category', () => {
    describe('when the expense chart is built', () => {
      it('then only expenses are shown, largest first, in a single color', () => {
        const data = expenseByCategory(
          [
            { categoryId: 1, categoryType: 'EXPENSE', total: 30 },
            { categoryId: 2, categoryType: 'INCOME', total: 2000 },
            { categoryId: 3, categoryType: 'EXPENSE', total: 120 },
          ],
          (id) => ({ 1: 'Spesa', 3: 'Bollette' })[id] ?? '?',
        )

        expect(data.labels).toEqual(['Bollette', 'Spesa'])
        expect(data.datasets).toHaveLength(1)
        expect(data.datasets[0]!.data).toEqual([120, 30])
        expect(data.datasets[0]!.backgroundColor).toBe(SERIES[0])
      })
    })
  })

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
})
