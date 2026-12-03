import { describe, it, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import TransfersView from '../TransfersView.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { rememberUser } from '@/offline/storage'
import { mountWithApp } from '@/test/mount'

const DialogStub = {
  name: 'TransferFormDialog',
  props: ['visible', 'transfer', 'queued'],
  template: '<div />',
}

describe('correction of a queued operation (FE-19)', () => {
  beforeEach(() => {
    localStorage.clear()
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
  })

  describe('given a transfer rejected at synchronization', () => {
    describe('when "Correggi" is pressed in the transfers view', () => {
      it('then the transfer form opens on the queued transfer', async () => {
        const pinia = createPinia()
        setActivePinia(pinia)
        const boards = useBoardsStore()
        boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
        boards.currentBoardId = 1
        useRegistryStore().boardId = 1
        const queued = useOfflineQueue().enqueue('transfer', 1, {
          date: '2026-12-03',
          fromAccountId: 1,
          toAccountId: 2,
          amount: 100,
          description: null,
        })
        const router = createRouter({
          history: createMemoryHistory(),
          routes: [{ path: '/boards/:boardId/transfers', component: { template: '<div />' } }],
        })
        await router.push('/boards/1/transfers')
        const wrapper = mountWithApp(TransfersView, {
          pinia,
          router,
          stubs: { TransfersTable: true, TransferFormDialog: DialogStub },
        })
        await flushPromises()

        await wrapper.find('[data-testid="queued-correct"]').trigger('click')

        const dialog = wrapper.findComponent({ name: 'TransferFormDialog' })
        expect(dialog.props('visible')).toBe(true)
        expect(dialog.props('transfer')).toBeNull()
        expect(dialog.props('queued')).toMatchObject({ id: queued.id, request: { amount: 100 } })
      })
    })
  })
})
