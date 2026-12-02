import { describe, it, expect } from 'vitest'
import { activeSection, boardSections } from '../navigation'

describe('navigation', () => {
  describe('given a board', () => {
    describe('when its sections are listed', () => {
      it('then each section points to the route of that board', () => {
        const sections = boardSections(7)

        expect(sections.map((s) => s.key)).toEqual([
          'entries',
          'transfers',
          'stats',
          'goals',
          'settings',
        ])
        expect(sections[0]!.to).toEqual({ name: 'entries', params: { boardId: 7 } })
        expect(sections[4]!.to).toEqual({ name: 'board-settings', params: { boardId: 7 } })
      })
    })
  })

  describe('given the current route', () => {
    describe('when the active section is computed', () => {
      it('then sub pages belong to their section and other pages to none', () => {
        expect(activeSection('entries')).toBe('entries')
        expect(activeSection('recurrences')).toBe('entries')
        expect(activeSection('board-settings')).toBe('settings')
        expect(activeSection('boards')).toBeNull()
        expect(activeSection(undefined)).toBeNull()
      })
    })
  })

  describe('given a board with goals disabled', () => {
    describe('when its sections are listed', () => {
      it('then the goals section is not offered', () => {
        const sections = boardSections(7, { goals: false })

        expect(sections.map((s) => s.key)).toEqual(['entries', 'transfers', 'stats', 'settings'])
      })
    })
  })
})
