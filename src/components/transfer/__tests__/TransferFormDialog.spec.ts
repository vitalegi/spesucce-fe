import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import TransferFormDialog from '../TransferFormDialog.vue'
import { transfersApi } from '@/api/transfers'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import { setOnline } from '@/offline/network'
import { rememberUser } from '@/offline/storage'
import { useOfflineQueue } from '@/stores/offlineQueue'
import type { Transfer, TransferRequest } from '@/types/api'

vi.mock('@/api/transfers', () => ({
  transfersApi: {
    create: vi.fn<(b: number, r: TransferRequest) => Promise<Transfer>>(),
    update: vi.fn<(b: number, id: number, r: TransferRequest) => Promise<Transfer>>(),
  },
}))

const SAVED: Transfer = {
  id: 8,
  recurrenceId: null,
  boardId: 1,
  date: '2026-11-25',
  fromAccountId: 2,
  toAccountId: 1,
  amount: 30,
  description: null,
  createdBy: 'g',
  createdAt: '',
  updatedBy: 'g',
  updatedAt: '',
}

describe('TransferFormDialog', () => {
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
      { id: 1, boardId: 1, name: 'Intesa', initialBalance: 0 },
      { id: 2, boardId: 1, name: 'Contanti', initialBalance: 0 },
    ]
    registry.favouriteAccountId = 2
    vi.mocked(transfersApi.create).mockReset().mockResolvedValue(SAVED)
    vi.mocked(transfersApi.update).mockReset().mockResolvedValue(SAVED)
  })

  describe('given a new transfer dialog', () => {
    describe('when a complete form is saved', () => {
      it('then the transfer is created from the favourite account and saved is emitted', async () => {
        const wrapper = mountWithApp(TransferFormDialog, {
          pinia,
          props: { visible: true, transfer: null },
        })
        await flushPromises()
        wrapper.vm.form.toAccountId = 1
        wrapper.vm.form.amount = 30

        await wrapper.vm.save()
        await flushPromises()

        expect(transfersApi.create).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ fromAccountId: 2, toAccountId: 1, amount: 30 }),
        )
        expect(wrapper.emitted('saved')).toHaveLength(1)
        expect(wrapper.emitted('update:visible')?.[0]).toEqual([false])
      })
    })
  })

  describe('given an existing transfer', () => {
    describe('when it is saved', () => {
      it('then the transfer is updated', async () => {
        const wrapper = mountWithApp(TransferFormDialog, {
          pinia,
          props: { visible: false, transfer: SAVED },
        })
        await wrapper.setProps({ visible: true })
        wrapper.vm.form.amount = 40

        await wrapper.vm.save()
        await flushPromises()

        expect(transfersApi.update).toHaveBeenCalledWith(
          1,
          8,
          expect.objectContaining({ amount: 40, fromAccountId: 2, toAccountId: 1 }),
        )
      })
    })
  })

  describe('given the network drops while saving a new transfer (FE-19)', () => {
    describe('when it is saved', () => {
      it('then it is queued and the dialog reports it', async () => {
        localStorage.clear()
        rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
        vi.mocked(transfersApi.create).mockRejectedValueOnce(new TypeError('Failed to fetch'))
        const wrapper = mountWithApp(TransferFormDialog, {
          pinia,
          props: { visible: true, transfer: null },
        })
        wrapper.vm.form.fromAccountId = 1
        wrapper.vm.form.toAccountId = 2
        wrapper.vm.form.amount = 100

        await wrapper.vm.save()
        await flushPromises()

        expect(useOfflineQueue().forBoard(1, 'transfer')).toHaveLength(1)
        expect(wrapper.emitted('queued')).toHaveLength(1)
        expect(wrapper.emitted('saved')).toBeUndefined()
        setOnline(true)
      })
    })
  })
})
