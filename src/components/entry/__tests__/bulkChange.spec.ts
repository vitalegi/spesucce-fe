import { describe, it, expect } from 'vitest'
import { bulkTagChange } from '../bulkChange'

describe('bulkTagChange', () => {
  describe('given tags to add and to remove', () => {
    describe('when the change is built', () => {
      it('then both lists are sent', () => {
        expect(bulkTagChange([9], [10, 11])).toEqual({ addTagIds: [9], removeTagIds: [10, 11] })
      })
    })
  })

  describe('given only tags to add', () => {
    describe('when the change is built', () => {
      it('then the empty removal list is omitted', () => {
        expect(bulkTagChange([9], [])).toEqual({ addTagIds: [9] })
      })
    })
  })

  describe('given no tags at all', () => {
    describe('when the change is built', () => {
      it('then there is nothing to apply', () => {
        expect(bulkTagChange([], [])).toBeNull()
      })
    })
  })

  describe('given the same tag to add and to remove', () => {
    describe('when the change is built', () => {
      it('then it is not applicable', () => {
        expect(bulkTagChange([9], [9])).toBeNull()
      })
    })
  })
})
