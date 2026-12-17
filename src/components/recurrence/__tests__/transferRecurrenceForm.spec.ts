import { describe, it, expect } from 'vitest'
import {
  emptyTransferRecurrenceForm,
  formFromTransferRecurrence,
  isComplete,
  toRequest,
} from '../transferRecurrenceForm'
import { describeRecurrence } from '../recurrenceForm'
import type { TransferRecurrence } from '@/types/api'

const RECURRENCE: TransferRecurrence = {
  id: 9,
  boardId: 1,
  frequency: 'MONTHLY',
  startDate: '2026-06-05',
  endDate: '2026-12-05',
  fromAccountId: 1,
  toAccountId: 2,
  amount: 150,
  description: 'quota casa',
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

describe('transfer recurrence form', () => {
  describe('given a favourite account', () => {
    describe('when a new form is created', () => {
      it('then it is monthly from today without end, out of the favourite account', () => {
        const form = emptyTransferRecurrenceForm(2, new Date(2026, 10, 25, 9))

        expect(form).toMatchObject({
          frequency: 'MONTHLY',
          fromAccountId: 2,
          toAccountId: null,
          endDate: null,
        })
        expect(form.startDate).toEqual(new Date(2026, 10, 25))
      })
    })
  })

  describe('given a saved transfer recurrence', () => {
    describe('when it is turned into a form and back into a request', () => {
      it('then the request has the same values', () => {
        const request = toRequest(formFromTransferRecurrence(RECURRENCE))

        expect(request).toEqual({
          frequency: 'MONTHLY',
          startDate: '2026-06-05',
          endDate: '2026-12-05',
          fromAccountId: 1,
          toAccountId: 2,
          amount: 150,
          description: 'quota casa',
        })
      })
    })

    describe('when it is described', () => {
      it('then frequency and range are spelled out', () => {
        expect(describeRecurrence(RECURRENCE)).toBe('Ogni mese dal 05/06/2026 al 05/12/2026')
      })
    })
  })

  describe('given a form', () => {
    const complete = () => formFromTransferRecurrence(RECURRENCE)

    describe('when both accounts are the same', () => {
      it('then it is not complete', () => {
        expect(isComplete({ ...complete(), toAccountId: 1 })).toBe(false)
      })
    })

    describe('when the destination is missing', () => {
      it('then it is not complete', () => {
        expect(isComplete({ ...complete(), toAccountId: null })).toBe(false)
      })
    })

    describe('when the end is before the start', () => {
      it('then it is not complete', () => {
        expect(isComplete({ ...complete(), endDate: new Date(2026, 0, 1) })).toBe(false)
      })
    })

    describe('when the description is blank', () => {
      it('then the request has no description', () => {
        expect(toRequest({ ...complete(), description: '  ' }).description).toBeNull()
      })
    })
  })
})
