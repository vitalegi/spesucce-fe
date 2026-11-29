import { describe, it, expect } from 'vitest'
import {
  installmentDates,
  installmentRequests,
  isInstallmentPlanComplete,
  splitInstallments,
} from '../installments'
import { emptyRecurrenceForm } from '../recurrenceForm'

describe('installments', () => {
  describe('given a total not divisible by the number of installments', () => {
    describe('when it is split', () => {
      it('then the remainder goes to the first installment', () => {
        expect(splitInstallments(100, 3)).toEqual([33.34, 33.33, 33.33])
        expect(splitInstallments(0.05, 3)).toEqual([0.03, 0.01, 0.01])
      })
    })
  })

  describe('given a total divisible by the number of installments', () => {
    describe('when it is split', () => {
      it('then every installment is equal', () => {
        expect(splitInstallments(90, 3)).toEqual([30, 30, 30])
      })
    })
  })

  describe('given any total and number of installments', () => {
    describe('when the installments are summed', () => {
      it('then they give back the total to the cent', () => {
        for (const [total, count] of [
          [1234.56, 7],
          [99.99, 12],
          [1000, 36],
        ] as const) {
          const cents = splitInstallments(total, count).reduce((s, v) => s + Math.round(v * 100), 0)
          expect(cents).toBe(Math.round(total * 100))
        }
      })
    })
  })

  describe('given a monthly plan starting on the 31st', () => {
    describe('when the dates are computed', () => {
      it('then each date keeps the day, reduced to the length of the month', () => {
        expect(installmentDates(new Date(2026, 0, 31), 'MONTHLY', 4)).toEqual([
          '2026-01-31',
          '2026-02-28',
          '2026-03-31',
          '2026-04-30',
        ])
      })
    })
  })

  describe('given a weekly plan', () => {
    describe('when the dates are computed', () => {
      it('then they are 7 days apart', () => {
        expect(installmentDates(new Date(2026, 11, 28), 'WEEKLY', 3)).toEqual([
          '2026-12-28',
          '2027-01-04',
          '2027-01-11',
        ])
      })
    })
  })

  describe('given a complete installment form', () => {
    const form = {
      ...emptyRecurrenceForm(2, new Date(2026, 0, 15)),
      categoryId: 5,
      amount: 100,
      description: '  assicurazione ',
      tagIds: [9],
    }

    describe('when the requests are built', () => {
      it('then there is one entry per installment with its date and amount', () => {
        expect(installmentRequests(form, 3)).toEqual([
          {
            date: '2026-01-15',
            accountId: 2,
            categoryId: 5,
            amount: 33.34,
            description: 'assicurazione',
            tagIds: [9],
            cashflowMonths: null,
          },
          {
            date: '2026-02-15',
            accountId: 2,
            categoryId: 5,
            amount: 33.33,
            description: 'assicurazione',
            tagIds: [9],
            cashflowMonths: null,
          },
          {
            date: '2026-03-15',
            accountId: 2,
            categoryId: 5,
            amount: 33.33,
            description: 'assicurazione',
            tagIds: [9],
            cashflowMonths: null,
          },
        ])
      })
    })

    describe('when the number of installments is out of range or too high for the total', () => {
      it('then the plan is not complete', () => {
        expect(isInstallmentPlanComplete(form, 3)).toBe(true)
        expect(isInstallmentPlanComplete(form, 1)).toBe(false)
        expect(isInstallmentPlanComplete(form, 121)).toBe(false)
        expect(isInstallmentPlanComplete(form, null)).toBe(false)
        expect(isInstallmentPlanComplete({ ...form, amount: 0.02 }, 3)).toBe(false)
      })
    })
  })
})
