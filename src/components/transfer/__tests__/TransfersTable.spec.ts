import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import TransfersTable from '../TransfersTable.vue'
import { transfersApi } from '@/api/transfers'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { Transfer, TransferPage, TransferQuery } from '@/types/api'

vi.mock('@/api/transfers', () => ({
  transfersApi: {
    search: vi.fn<(b: number, q: TransferQuery) => Promise<TransferPage>>(),
    remove: vi.fn<(b: number, id: number) => Promise<void>>(),
  },
}))

function transfer(id: number): Transfer {
  return {
    id,
    boardId: 1,
    date: '2026-11-20',
    fromAccountId: 1,
    toAccountId: 2,
    amount: 1250,
    description: 'pareggio',
    createdBy: 'g',
    createdAt: '',
    updatedBy: 'g',
    updatedAt: '',
  }
}

describe('TransfersTable', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.boardId = 1
    registry.accounts = [
      { id: 1, boardId: 1, name: 'Giorgio', initialBalance: 0 },
      { id: 2, boardId: 1, name: 'Federica', initialBalance: 0 },
    ]
    vi.mocked(transfersApi.search)
      .mockReset()
      .mockResolvedValue({ items: [transfer(1)], total: 1, page: 0, size: 50 })
    vi.mocked(transfersApi.remove).mockReset().mockResolvedValue()
  })

  describe('given transfers of the board', () => {
    describe('when the table is shown', () => {
      it('then rows show both account names and the amount', async () => {
        const wrapper = mountWithApp(TransfersTable, { pinia })
        await flushPromises()

        expect(transfersApi.search).toHaveBeenCalledWith(1, { page: 0, size: 50 })
        expect(wrapper.text()).toContain('Giorgio')
        expect(wrapper.text()).toContain('Federica')
        expect(wrapper.text()).toMatch(/1\.250,00\s€/)
      })
    })

    describe('when filtered by account', () => {
      it('then transfers of that account are searched from the first page', async () => {
        const wrapper = mountWithApp(TransfersTable, { pinia })
        await flushPromises()

        wrapper.vm.accountId = 2
        await flushPromises()

        expect(transfersApi.search).toHaveBeenLastCalledWith(1, { page: 0, size: 50, accountId: 2 })
      })
    })

    describe('when a transfer is deleted', () => {
      it('then it is removed and the list is reloaded', async () => {
        const wrapper = mountWithApp(TransfersTable, { pinia })
        await flushPromises()
        vi.mocked(transfersApi.search).mockClear()

        await wrapper.vm.remove(transfer(1))
        await flushPromises()

        expect(transfersApi.remove).toHaveBeenCalledWith(1, 1)
        expect(transfersApi.search).toHaveBeenCalledTimes(1)
      })
    })
  })
})
