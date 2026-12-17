import { describe, it, expect } from 'vitest'
import { actionLabel, describeChange, entityLabel } from '../auditFormat'
import type { AuditLog } from '@/types/api'

const names = {
  accountName: (id: number) => ({ 1: 'Intesa', 2: 'Contanti' })[id] ?? '?',
  categoryName: (id: number) => ({ 5: 'Spesa' })[id] ?? '?',
}

function log(entityType: AuditLog['entityType'], data: Record<string, unknown>): AuditLog {
  return {
    id: 1,
    createdAt: '2026-11-25T10:00:00Z',
    user: 'giorgio',
    entityType,
    entityId: 3,
    action: 'UPDATE',
    data,
  }
}

describe('audit format', () => {
  describe('given an entry change', () => {
    describe('when it is described', () => {
      it('then date, signed amount, category, account and description are shown', () => {
        const text = describeChange(
          log('ENTRY', {
            date: '2026-11-20',
            amount: 12.5,
            categoryType: 'EXPENSE',
            categoryId: 5,
            accountId: 1,
            description: 'pane',
          }),
          names,
          'EUR',
        )

        expect(text).toMatch(/^20\/11\/2026 · -12,50\s€ · Spesa · Intesa · pane$/)
      })
    })
  })

  describe('given a transfer change', () => {
    describe('when it is described', () => {
      it('then both accounts and the amount are shown', () => {
        const text = describeChange(
          log('TRANSFER', { date: '2026-11-20', fromAccountId: 1, toAccountId: 2, amount: 50 }),
          names,
          'EUR',
        )

        expect(text).toMatch(/^20\/11\/2026 · Intesa → Contanti · 50,00\s€$/)
      })
    })
  })

  describe('given a transfer recurrence change', () => {
    describe('when it is described', () => {
      it('then the start date, both accounts and the amount are shown', () => {
        const text = describeChange(
          log('TRANSFER_RECURRENCE', {
            startDate: '2026-12-05',
            fromAccountId: 1,
            toAccountId: 2,
            amount: 150,
            description: 'quota casa',
          }),
          names,
          'EUR',
        )

        expect(text).toMatch(/^05\/12\/2026 · Intesa → Contanti · 150,00\s€ · quota casa$/)
      })
    })
  })

  describe('given registry and member changes', () => {
    describe('when they are described', () => {
      it('then the name is shown', () => {
        expect(describeChange(log('ACCOUNT', { name: 'Intesa' }), names, 'EUR')).toBe('Intesa')
        expect(describeChange(log('MEMBER', { username: 'federica' }), names, 'EUR')).toBe(
          'federica',
        )
        expect(describeChange(log('GOAL', { categoryId: null }), names, 'EUR')).toBe(
          'Tutte le uscite',
        )
      })
    })
  })

  describe('given action and entity codes', () => {
    describe('when they are labelled', () => {
      it('then Italian labels are used', () => {
        expect(actionLabel('CREATE')).toBe('Creato')
        expect(actionLabel('DELETE')).toBe('Eliminato')
        expect(entityLabel('ENTRY')).toBe('Movimento')
        expect(entityLabel('RECURRENCE')).toBe('Ricorrenza')
        expect(entityLabel('TRANSFER_RECURRENCE')).toBe('Trasferimento ricorrente')
      })
    })
  })
})
