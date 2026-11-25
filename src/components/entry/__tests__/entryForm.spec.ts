import { describe, it, expect } from 'vitest'
import { emptyForm, formFromEntry, isComplete, toRequest, withType } from '../entryForm'
import type { Category, Entry } from '@/types/api'

const CATEGORIES: Category[] = [
  { id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' },
  { id: 6, boardId: 1, name: 'Stipendio', type: 'INCOME' },
]

describe('entry form', () => {
  describe('given a favourite account', () => {
    describe('when a new form is created', () => {
      it('then it is an expense of today on the favourite account', () => {
        const form = emptyForm(3, new Date(2026, 10, 25))

        expect(form.type).toBe('EXPENSE')
        expect(form.accountId).toBe(3)
        expect(form.date).toEqual(new Date(2026, 10, 25))
        expect(form.amount).toBeNull()
        expect(form.tagIds).toEqual([])
      })
    })
  })

  describe('given an expense form with an expense category', () => {
    describe('when the type becomes income', () => {
      it('then the category is cleared', () => {
        const form = { ...emptyForm(null), categoryId: 5 }

        const changed = withType(form, 'INCOME', CATEGORIES)

        expect(changed.type).toBe('INCOME')
        expect(changed.categoryId).toBeNull()
      })
    })

    describe('when the type stays expense', () => {
      it('then the category is kept', () => {
        const form = { ...emptyForm(null), categoryId: 5 }

        expect(withType(form, 'EXPENSE', CATEGORIES).categoryId).toBe(5)
      })
    })
  })

  describe('given a form without amount', () => {
    describe('when completeness is checked', () => {
      it('then it is not complete', () => {
        const form = { ...emptyForm(1), categoryId: 5 }

        expect(isComplete(form)).toBe(false)
      })
    })
  })

  describe('given a complete form', () => {
    describe('when the request is built', () => {
      it('then dates are ISO and the description is trimmed or null', () => {
        const form = {
          ...emptyForm(1, new Date(2026, 0, 5)),
          categoryId: 5,
          amount: 12.5,
          description: '  pane  ',
          tagIds: [9],
        }

        expect(isComplete(form)).toBe(true)
        expect(toRequest(form)).toEqual({
          date: '2026-01-05',
          accountId: 1,
          categoryId: 5,
          amount: 12.5,
          description: 'pane',
          tagIds: [9],
          cashflowMonths: null,
        })
        expect(toRequest({ ...form, description: '   ' }).description).toBeNull()
      })
    })
  })

  describe('given an existing entry', () => {
    describe('when a form is created from it', () => {
      it('then every field is prefilled', () => {
        const entry: Entry = {
          id: 1,
          boardId: 1,
          date: '2026-11-20',
          accountId: 2,
          categoryId: 6,
          categoryType: 'INCOME',
          amount: 1500,
          description: 'novembre',
          tagIds: [9],
          recurrenceId: null,
          cashflowMonths: null,
          createdBy: 'a',
          createdAt: '',
          updatedBy: 'a',
          updatedAt: '',
        }

        const form = formFromEntry(entry)

        expect(form).toEqual({
          type: 'INCOME',
          date: new Date(2026, 10, 20),
          accountId: 2,
          categoryId: 6,
          amount: 1500,
          description: 'novembre',
          tagIds: [9],
          cashflowMonths: null,
        })
      })
    })
  })

  describe('given an entry spread over 12 months in the cashflow', () => {
    describe('when it is edited and converted back to a request', () => {
      it('then the number of months is kept', () => {
        const form = {
          ...emptyForm(1),
          categoryId: 5,
          amount: 600,
          cashflowMonths: 12,
        }

        expect(toRequest(form).cashflowMonths).toBe(12)
      })
    })
  })

  describe('given a new form', () => {
    describe('when it is converted to a request without spreading', () => {
      it('then cashflowMonths is null', () => {
        const form = { ...emptyForm(1), categoryId: 5, amount: 10 }

        expect(form.cashflowMonths).toBeNull()
        expect(toRequest(form).cashflowMonths).toBeNull()
      })
    })
  })

  describe('given a spread of a single month', () => {
    describe('when completeness is checked', () => {
      it('then the form is not complete (2 to 120 months)', () => {
        const form = { ...emptyForm(1), categoryId: 5, amount: 10, cashflowMonths: 1 }

        expect(isComplete(form)).toBe(false)
      })
    })
  })
})
