import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import AccountsPanel from '../AccountsPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import { toIsoDate } from '@/composables/format'
import type { BoardRole } from '@/types/api'

function givenBoard(pinia: Pinia, role: BoardRole) {
  setActivePinia(pinia)
  const boards = useBoardsStore()
  boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role, createdAt: '' }]
  boards.currentBoardId = 1
  const registry = useRegistryStore()
  registry.boardId = 1
  registry.accounts = [
    { id: 1, boardId: 1, name: 'Intesa', initialBalance: 100 },
    { id: 2, boardId: 1, name: 'Contanti', initialBalance: 0 },
  ]
  registry.favouriteAccountId = 1
  return registry
}

describe('AccountsPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
  })

  describe('given the owner', () => {
    describe('when a new account is submitted', () => {
      it('then it is created with the initial balance', async () => {
        const registry = givenBoard(pinia, 'OWNER')
        const create = vi.spyOn(registry, 'createAccount').mockResolvedValue()
        const wrapper = mountWithApp(AccountsPanel, { pinia })

        await wrapper.find('[data-testid="new-account-name"]').setValue('Directa')
        await wrapper.vm.addAccount()
        await flushPromises()

        expect(create).toHaveBeenCalledWith({ name: 'Directa', initialBalance: null })
      })
    })
  })

  describe('given a member', () => {
    describe('when the panel is shown', () => {
      it('then the creation of accounts is not offered', () => {
        givenBoard(pinia, 'MEMBER')

        const wrapper = mountWithApp(AccountsPanel, { pinia })

        expect(wrapper.find('[data-testid="new-account-name"]').exists()).toBe(false)
      })
    })

    describe('when another account is marked as favourite', () => {
      it('then the favourite is changed', async () => {
        const registry = givenBoard(pinia, 'MEMBER')
        const setFavourite = vi.spyOn(registry, 'setFavourite').mockResolvedValue()
        const wrapper = mountWithApp(AccountsPanel, { pinia })

        await wrapper.findAll('[data-testid="favourite-toggle"]')[1]!.trigger('click')
        await flushPromises()

        expect(setFavourite).toHaveBeenCalledWith(2)
      })
    })
  })

  describe('given the owner and an open account', () => {
    describe('when it is closed with a chosen date', () => {
      it('then it is closed from that date', async () => {
        const registry = givenBoard(pinia, 'OWNER')
        const close = vi.spyOn(registry, 'closeAccount').mockResolvedValue()
        const wrapper = mountWithApp(AccountsPanel, { pinia })

        await wrapper.findAll('[data-testid="close-account"]')[0]!.trigger('click')
        wrapper.vm.closing!.date = new Date(2026, 0, 31)
        await wrapper.vm.confirmClose()
        await flushPromises()

        expect(close).toHaveBeenCalledWith(1, '2026-01-31')
        expect(wrapper.vm.closing).toBeNull()
      })
    })

    describe('when it is closed without changing the date', () => {
      it('then it is closed today', async () => {
        const registry = givenBoard(pinia, 'OWNER')
        const close = vi.spyOn(registry, 'closeAccount').mockResolvedValue()
        const wrapper = mountWithApp(AccountsPanel, { pinia })

        await wrapper.findAll('[data-testid="close-account"]')[1]!.trigger('click')
        await wrapper.vm.confirmClose()

        expect(close).toHaveBeenCalledWith(2, toIsoDate(new Date()))
      })
    })
  })

  describe('given a closed account', () => {
    describe('when the panel is shown to a member', () => {
      it('then the closing date is shown and it cannot be favourite nor reopened', () => {
        const registry = givenBoard(pinia, 'MEMBER')
        registry.accounts[0]!.closedAt = '2026-01-31'

        const wrapper = mountWithApp(AccountsPanel, { pinia })

        const row = wrapper.findAll('li')[0]!
        expect(row.text()).toContain('chiuso dal 31/01/2026')
        expect(row.find('[data-testid="favourite-toggle"]').exists()).toBe(false)
        expect(row.find('[data-testid="reopen-account"]').exists()).toBe(false)
      })
    })

    describe('when the owner reopens it', () => {
      it('then the account is reopened', async () => {
        const registry = givenBoard(pinia, 'OWNER')
        registry.accounts[0]!.closedAt = '2026-01-31'
        const reopen = vi.spyOn(registry, 'reopenAccount').mockResolvedValue()
        const wrapper = mountWithApp(AccountsPanel, { pinia })

        await wrapper.find('[data-testid="reopen-account"]').trigger('click')
        await flushPromises()

        expect(reopen).toHaveBeenCalledWith(1)
      })
    })
  })
})
