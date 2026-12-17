import { describe, it, expect } from 'vitest'
import { emptyTransferForm, formFromTransfer, isComplete, toRequest } from '../transferForm'
import type { Transfer } from '@/types/api'

const TRANSFER: Transfer = {
  id: 4,
  recurrenceId: null,
  boardId: 1,
  date: '2026-11-20',
  fromAccountId: 1,
  toAccountId: 2,
  amount: 150,
  description: 'pareggio',
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

describe('transfer form', () => {
  describe('given a favourite account', () => {
    describe('when a new form is created', () => {
      it('then it starts today from the favourite account', () => {
        const form = emptyTransferForm(3, new Date(2026, 10, 25, 18, 30))

        expect(form.fromAccountId).toBe(3)
        expect(form.toAccountId).toBeNull()
        expect(form.date).toEqual(new Date(2026, 10, 25))
      })
    })
  })

  describe('given the same account on both sides', () => {
    describe('when completeness is checked', () => {
      it('then the form is not complete', () => {
        const form = { ...emptyTransferForm(1), toAccountId: 1, amount: 10 }

        expect(isComplete(form)).toBe(false)
      })
    })
  })

  describe('given an existing transfer', () => {
    describe('when it is edited and converted back to a request', () => {
      it('then the request has the same values and a trimmed description', () => {
        const form = { ...formFromTransfer(TRANSFER), description: '  pareggio  ' }

        expect(toRequest(form)).toEqual({
          date: '2026-11-20',
          fromAccountId: 1,
          toAccountId: 2,
          amount: 150,
          description: 'pareggio',
        })
      })
    })
  })

  describe('given an empty description', () => {
    describe('when converted to a request', () => {
      it('then the description is null', () => {
        const form = { ...formFromTransfer(TRANSFER), description: '   ' }

        expect(toRequest(form).description).toBeNull()
      })
    })
  })
})
