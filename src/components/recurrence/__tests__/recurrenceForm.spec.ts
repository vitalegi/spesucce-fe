import { describe, it, expect } from 'vitest'
import {
  describeRecurrence,
  emptyRecurrenceForm,
  formFromRecurrence,
  isComplete,
  toRequest,
} from '../recurrenceForm'
import type { Recurrence } from '@/types/api'

const RECURRENCE: Recurrence = {
  id: 7,
  boardId: 1,
  frequency: 'MONTHLY',
  startDate: '2026-06-05',
  endDate: null,
  accountId: 2,
  categoryId: 5,
  categoryType: 'EXPENSE',
  amount: 85,
  description: 'luce e gas',
  tagIds: [3],
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

describe('recurrence form', () => {
  describe('given a favourite account', () => {
    describe('when a new form is created', () => {
      it('then it is a monthly expense from today without end', () => {
        const form = emptyRecurrenceForm(2, new Date(2026, 10, 25, 9))

        expect(form).toMatchObject({
          type: 'EXPENSE',
          frequency: 'MONTHLY',
          accountId: 2,
          endDate: null,
        })
        expect(form.startDate).toEqual(new Date(2026, 10, 25))
        expect(isComplete(form)).toBe(false)
      })
    })
  })

  describe('given an existing recurrence', () => {
    describe('when it is converted back to a request', () => {
      it('then all fields are kept', () => {
        expect(toRequest(formFromRecurrence(RECURRENCE))).toEqual({
          frequency: 'MONTHLY',
          startDate: '2026-06-05',
          endDate: null,
          accountId: 2,
          categoryId: 5,
          amount: 85,
          description: 'luce e gas',
          tagIds: [3],
        })
      })
    })

    describe('when the end is before the start', () => {
      it('then the form is not complete', () => {
        const form = { ...formFromRecurrence(RECURRENCE), endDate: new Date(2026, 0, 1) }

        expect(isComplete(form)).toBe(false)
      })
    })
  })

  describe('given recurrences with and without end', () => {
    describe('when they are described', () => {
      it('then frequency and dates are in Italian', () => {
        expect(describeRecurrence(RECURRENCE)).toBe('Ogni mese dal 05/06/2026')
        expect(
          describeRecurrence({ ...RECURRENCE, frequency: 'WEEKLY', endDate: '2026-12-31' }),
        ).toBe('Ogni settimana dal 05/06/2026 al 31/12/2026')
      })
    })
  })
})
