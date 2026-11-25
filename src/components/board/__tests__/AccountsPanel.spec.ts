import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import AccountsPanel from '../AccountsPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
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
      it('then accounts are listed but cannot be created', () => {
        givenBoard(pinia, 'MEMBER')

        const wrapper = mountWithApp(AccountsPanel, { pinia })

        expect(wrapper.text()).toContain('Intesa')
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
})
