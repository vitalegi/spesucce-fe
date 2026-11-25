import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import GoalStatusPanel from '../GoalStatusPanel.vue'
import { goalsApi } from '@/api/goals'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { GoalStatus } from '@/types/api'

vi.mock('@/api/goals', () => ({
  goalsApi: {
    status: vi.fn<(b: number, from?: string, to?: string) => Promise<GoalStatus>>(),
  },
}))

const STATUS: GoalStatus = {
  from: '2026-11-01',
  to: '2026-11-30',
  uncoveredExpense: 25,
  accounts: [
    { accountId: 1, spent: 120, expected: 110, difference: 10 },
    { accountId: 2, spent: 40, expected: 50, difference: -10 },
  ],
  cumulative: [
    { accountId: 1, spent: 500, expected: 560, difference: -60 },
    { accountId: 2, spent: 560, expected: 500, difference: 60 },
  ],
}

describe('GoalStatusPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 25, 12))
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
    registry.favouriteAccountId = 1
    vi.mocked(goalsApi.status).mockReset().mockResolvedValue(STATUS)
  })

  afterEach(() => vi.useRealTimers())

  describe('given goals and movements', () => {
    describe('when the panel is shown', () => {
      it('then the current month status and the cumulative balance per account are shown', async () => {
        const wrapper = mountWithApp(GoalStatusPanel, { pinia })
        await flushPromises()

        expect(goalsApi.status).toHaveBeenCalledWith(1, '2026-11-01', '2026-11-30')
        const cards = wrapper.findAll('[data-testid="goal-balance"]')
        expect(cards).toHaveLength(2)
        expect(cards[0]!.text()).toContain('Giorgio')
        expect(cards[0]!.text()).toMatch(/Devi 60,00\s€/)
        expect(cards[0]!.classes()).toContain('favourite')
        expect(cards[1]!.text()).toMatch(/Deve ricevere 60,00\s€/)
        expect(wrapper.text()).toMatch(/25,00\s€/)
      })
    })
  })
})
