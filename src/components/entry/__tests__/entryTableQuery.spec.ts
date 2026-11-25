import { describe, it, expect } from 'vitest'
import { toEntryQuery, signedAmount } from '../entryTableQuery'

describe('entry table query', () => {
  describe('given the second page sorted by amount ascending with filters', () => {
    describe('when the query is built', () => {
      it('then paging, sorting and filters are mapped', () => {
        const query = toEntryQuery(
          { first: 50, rows: 50, sortField: 'amount', sortOrder: 1 },
          { search: ' pane ', tagIds: [3], accountId: 2, categoryId: null },
        )

        expect(query).toEqual({
          page: 1,
          size: 50,
          sort: 'amount',
          dir: 'asc',
          search: 'pane',
          tagIds: [3],
          accountId: 2,
          categoryId: undefined,
        })
      })
    })
  })

  describe('given no sorting chosen', () => {
    describe('when the query is built', () => {
      it('then the newest entries come first', () => {
        const query = toEntryQuery(
          { first: 0, rows: 25 },
          { search: '', tagIds: [], accountId: null, categoryId: null },
        )

        expect(query.sort).toBe('date')
        expect(query.dir).toBe('desc')
        expect(query.search).toBeUndefined()
        expect(query.tagIds).toBeUndefined()
      })
    })
  })

  describe('given an unknown sort field', () => {
    describe('when the query is built', () => {
      it('then the default sorting is used', () => {
        const query = toEntryQuery(
          { first: 0, rows: 25, sortField: 'accountId', sortOrder: -1 },
          { search: '', tagIds: [], accountId: null, categoryId: null },
        )

        expect(query.sort).toBe('date')
      })
    })
  })

  describe('given an expense and an income', () => {
    describe('when the signed amount is computed', () => {
      it('then expenses are negative', () => {
        expect(signedAmount({ amount: 10, categoryType: 'EXPENSE' })).toBe(-10)
        expect(signedAmount({ amount: 10, categoryType: 'INCOME' })).toBe(10)
      })
    })
  })
})
