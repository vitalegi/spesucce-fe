import { describe, it, expect } from 'vitest'
import { balanceMessage } from '../goalStatus'

describe('goal status message', () => {
  describe('given the own (favourite) account', () => {
    describe('when the others owe money to it', () => {
      it('then it says the others owe you', () => {
        expect(balanceMessage(60, true, 'EUR')).toMatch(/^Gli altri ti devono 60,00\s€$/)
      })
    })

    describe('when it owes money', () => {
      it('then it says you owe', () => {
        expect(balanceMessage(-12.5, true, 'EUR')).toMatch(/^Devi 12,50\s€$/)
      })
    })
  })

  describe('given another account', () => {
    describe('when it is owed money or owes money', () => {
      it('then the message is in the third person', () => {
        expect(balanceMessage(60, false, 'EUR')).toMatch(/^Deve ricevere 60,00\s€$/)
        expect(balanceMessage(-60, false, 'EUR')).toMatch(/^Deve dare 60,00\s€$/)
      })
    })
  })

  describe('given a difference below half a cent', () => {
    describe('when the message is built', () => {
      it('then the account is even', () => {
        expect(balanceMessage(0.004, true, 'EUR')).toBe('Sei in pari')
        expect(balanceMessage(-0.004, false, 'EUR')).toBe('In pari')
      })
    })
  })
})
