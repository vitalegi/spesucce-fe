import { describe, it, expect } from 'vitest'
import { emptyGoalForm, formFromGoal, isComplete, sharesTotal, toRequest } from '../goalForm'
import type { Goal } from '@/types/api'

const ACCOUNTS = [
  { id: 1, name: 'Giorgio' },
  { id: 2, name: 'Federica' },
  { id: 3, name: 'Contanti' },
]

describe('goal form', () => {
  describe('given three accounts', () => {
    describe('when a new form is created', () => {
      it('then the shares are split equally and sum to 100', () => {
        const form = emptyGoalForm(ACCOUNTS)

        expect(form.shares.map((s) => s.percentage)).toEqual([33.333333, 33.333333, 33.333334])
        expect(sharesTotal(form)).toBeCloseTo(100, 6)
        expect(form.categoryId).toBeNull()
        expect(form.always).toBe(true)
        expect(isComplete(form)).toBe(true)
      })
    })
  })

  describe('given shares not summing to 100', () => {
    describe('when completeness is checked', () => {
      it('then the form is not complete', () => {
        const form = emptyGoalForm(ACCOUNTS)
        form.shares[0]!.percentage = 50

        expect(isComplete(form)).toBe(false)
      })
    })
  })

  describe('given a range with the end before the start', () => {
    describe('when completeness is checked', () => {
      it('then the form is not complete', () => {
        const form = {
          ...emptyGoalForm(ACCOUNTS),
          always: false,
          validFrom: new Date(2026, 11, 20),
          validTo: new Date(2026, 11, 5),
        }

        expect(isComplete(form)).toBe(false)
      })
    })
  })

  describe('given an existing category goal with a range', () => {
    const goal: Goal = {
      id: 9,
      boardId: 1,
      categoryId: 5,
      validFrom: '2026-12-05',
      validTo: '2026-12-25',
      shares: [
        { goalId: 9, accountId: 1, percentage: 70 },
        { goalId: 9, accountId: 2, percentage: 30 },
        { goalId: 9, accountId: 3, percentage: 0 },
      ],
    }

    describe('when it is edited and converted back to a request', () => {
      it('then dates and shares are kept', () => {
        expect(toRequest(formFromGoal(goal, ACCOUNTS))).toEqual({
          categoryId: 5,
          validFrom: '2026-12-05',
          validTo: '2026-12-25',
          shares: [
            { accountId: 1, percentage: 70 },
            { accountId: 2, percentage: 30 },
            { accountId: 3, percentage: 0 },
          ],
        })
      })
    })

    describe('when "always" is chosen', () => {
      it('then the request has no dates', () => {
        const form = { ...formFromGoal(goal, ACCOUNTS), always: true }

        expect(toRequest(form)).toMatchObject({ validFrom: null, validTo: null })
      })
    })
  })
})
