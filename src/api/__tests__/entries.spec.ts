import { describe, it, expect } from 'vitest'
import { entryQueryString } from '../entries'

describe('entryQueryString', () => {
  describe('given search criteria with several tags and empty fields', () => {
    describe('when the query string is built', () => {
      it('then tags are repeated and empty fields are omitted', () => {
        const qs = entryQueryString({
          search: 'pane',
          tagIds: [1, 2],
          accountId: undefined,
          page: 0,
          from: '',
        })

        expect(qs).toBe('?search=pane&tagIds=1&tagIds=2&page=0')
      })
    })
  })

  describe('given no criteria', () => {
    describe('when the query string is built', () => {
      it('then it is empty', () => {
        expect(entryQueryString({})).toBe('')
      })
    })
  })
})
