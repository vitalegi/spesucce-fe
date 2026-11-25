import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import AuditPanel from '../AuditPanel.vue'
import { auditApi } from '@/api/audit'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { AuditPage, AuditQuery } from '@/types/api'

vi.mock('@/api/audit', () => ({
  auditApi: { search: vi.fn<(b: number, q: AuditQuery) => Promise<AuditPage>>() },
}))

describe('AuditPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.boardId = 1
    registry.accounts = [{ id: 1, boardId: 1, name: 'Intesa', initialBalance: 0 }]
    vi.mocked(auditApi.search)
      .mockReset()
      .mockResolvedValue({
        items: [
          {
            id: 9,
            createdAt: '2026-11-25T10:00:00Z',
            user: 'federica',
            entityType: 'ACCOUNT',
            entityId: 1,
            action: 'CREATE',
            data: { name: 'Intesa' },
          },
        ],
        total: 1,
        page: 0,
        size: 50,
      })
  })

  describe('given the history of the board', () => {
    describe('when the panel is shown', () => {
      it('then the newest changes are listed with author, action and element', async () => {
        const wrapper = mountWithApp(AuditPanel, { pinia })
        await flushPromises()

        expect(auditApi.search).toHaveBeenCalledWith(1, { page: 0, size: 50 })
        const text = wrapper.text()
        expect(text).toContain('federica')
        expect(text).toContain('Creato')
        expect(text).toContain('Account')
        expect(text).toContain('Intesa')
      })
    })

    describe('when filtered by element type', () => {
      it('then the first page of that type is loaded', async () => {
        const wrapper = mountWithApp(AuditPanel, { pinia })
        await flushPromises()

        wrapper.vm.entityType = 'ENTRY'
        await flushPromises()

        expect(auditApi.search).toHaveBeenLastCalledWith(1, {
          page: 0,
          size: 50,
          entityType: 'ENTRY',
        })
      })
    })
  })
})
