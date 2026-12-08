import { describe, it, expect } from 'vitest'
import {
  granularityOf,
  granularityOptions,
  periodLabel,
  periodRange,
  shiftPeriod,
  type Period,
} from '../period'

const NOV_25 = new Date(2026, 10, 25)

describe('period', () => {
  describe('given a month period', () => {
    const period: Period = { kind: 'month', anchor: NOV_25 }

    describe('when its range is computed', () => {
      it('then it spans the whole month', () => {
        expect(periodRange(period)).toEqual({ from: '2026-11-01', to: '2026-11-30' })
      })
    })

    describe('when it is shifted back from the 31st of a month', () => {
      it('then it moves to the previous month without skipping', () => {
        const shifted = shiftPeriod({ kind: 'month', anchor: new Date(2026, 2, 31) }, -1)

        expect(periodRange(shifted)).toEqual({ from: '2026-02-01', to: '2026-02-28' })
      })
    })

    describe('when it is labelled', () => {
      it('then month and year are in Italian', () => {
        expect(periodLabel(period)).toBe('novembre 2026')
      })
    })

    describe('when the granularity is chosen', () => {
      it('then it is daily', () => {
        expect(granularityOf(period)).toBe('DAY')
      })
    })
  })

  describe('given a year period', () => {
    describe('when it is shifted forward', () => {
      it('then it covers the next calendar year by month', () => {
        const shifted = shiftPeriod({ kind: 'year', anchor: NOV_25 }, 1)

        expect(periodRange(shifted)).toEqual({ from: '2027-01-01', to: '2027-12-31' })
        expect(periodLabel(shifted)).toBe('2027')
        expect(granularityOf(shifted)).toBe('MONTH')
      })
    })
  })

  describe('given the last 30 days', () => {
    describe('when the range is computed and shifted back', () => {
      it('then 30 days ending on the anchor are covered, then the 30 before', () => {
        const period: Period = { kind: 'last30', anchor: NOV_25 }

        expect(periodRange(period)).toEqual({ from: '2026-10-27', to: '2026-11-25' })
        expect(periodRange(shiftPeriod(period, -1))).toEqual({
          from: '2026-09-27',
          to: '2026-10-26',
        })
        expect(periodLabel(period)).toBe('27/10/2026 – 25/11/2026')
      })
    })
  })

  describe('given the last 90 days', () => {
    describe('when the granularity is chosen', () => {
      it('then it is weekly', () => {
        expect(granularityOf({ kind: 'last90', anchor: NOV_25 })).toBe('WEEK')
      })
    })
  })

  describe('given the whole history', () => {
    describe('when range and label are computed', () => {
      it('then there is no fixed range and shifting does nothing', () => {
        const period: Period = { kind: 'all', anchor: NOV_25 }

        expect(periodRange(period)).toBeNull()
        expect(periodLabel(period)).toBe('Tutto')
        expect(shiftPeriod(period, 1)).toEqual(period)
        expect(granularityOf(period)).toBe('MONTH')
      })
    })
  })

  describe('given each kind of period', () => {
    describe('when the spans offered for its charts are listed', () => {
      it('then they depend on the length of the period and include the default one', () => {
        const kinds = ['month', 'last30', 'last90', 'year', 'all'] as const

        const offered = kinds.map((kind) => granularityOptions(kind))

        expect(offered).toEqual([
          ['DAY', 'WEEK'],
          ['DAY', 'WEEK'],
          ['DAY', 'WEEK', 'MONTH'],
          ['WEEK', 'MONTH'],
          ['WEEK', 'MONTH', 'YEAR'],
        ])
        kinds.forEach((kind, i) =>
          expect(offered[i]).toContain(granularityOf({ kind, anchor: NOV_25 })),
        )
      })
    })
  })
})
