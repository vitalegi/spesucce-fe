import { describe, it, expect } from 'vitest'
import { formatDate, formatMoney, toIsoDate } from '../format'

describe('format', () => {
  describe('given an amount of four digits', () => {
    describe('when it is formatted', () => {
      it('then the thousands separator is shown', () => {
        expect(formatMoney(1500)).toMatch(/^1\.500,00\s€$/)
      })
    })
  })

  describe('given a negative amount of millions', () => {
    describe('when it is formatted', () => {
      it('then every thousands group is separated', () => {
        expect(formatMoney(-1234567.5)).toMatch(/^-1\.234\.567,50\s€$/)
      })
    })
  })

  describe('given another currency', () => {
    describe('when an amount is formatted', () => {
      it('then that currency is used', () => {
        expect(formatMoney(10, 'CHF')).toContain('CHF')
      })
    })
  })

  describe('given an ISO date', () => {
    describe('when it is formatted', () => {
      it('then it is in Italian order', () => {
        expect(formatDate('2026-11-05')).toBe('05/11/2026')
      })
    })
  })

  describe('given a local date', () => {
    describe('when it is converted to ISO', () => {
      it('then no timezone shift happens', () => {
        expect(toIsoDate(new Date(2026, 0, 1))).toBe('2026-01-01')
      })
    })
  })
})
