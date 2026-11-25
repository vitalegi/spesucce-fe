import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import GoalsPanel from '../GoalsPanel.vue'
import { goalsApi } from '@/api/goals'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { BoardRole, Goal, GoalRequest } from '@/types/api'

vi.mock('@/api/goals', () => ({
  goalsApi: {
    list: vi.fn<(b: number) => Promise<Goal[]>>(),
    create: vi.fn<(b: number, r: GoalRequest) => Promise<Goal>>(),
    update: vi.fn<(b: number, id: number, r: GoalRequest) => Promise<Goal>>(),
    remove: vi.fn<(b: number, id: number) => Promise<void>>(),
  },
}))

const GOALS: Goal[] = [
  {
    id: 1,
    boardId: 1,
    categoryId: null,
    validFrom: null,
    validTo: null,
    shares: [
      { goalId: 1, accountId: 1, percentage: 50 },
      { goalId: 1, accountId: 2, percentage: 50 },
    ],
  },
  {
    id: 2,
    boardId: 1,
    categoryId: 5,
    validFrom: '2026-12-05',
    validTo: '2026-12-25',
    shares: [
      { goalId: 2, accountId: 1, percentage: 70 },
      { goalId: 2, accountId: 2, percentage: 30 },
    ],
  },
]

function setUp(role: BoardRole): Pinia {
  const pinia = createPinia()
  setActivePinia(pinia)
  const boards = useBoardsStore()
  boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role, createdAt: '' }]
  boards.currentBoardId = 1
  const registry = useRegistryStore()
  registry.boardId = 1
  registry.accounts = [
    { id: 1, boardId: 1, name: 'Giorgio', initialBalance: 0 },
    { id: 2, boardId: 1, name: 'Federica', initialBalance: 0 },
  ]
  registry.categories = [{ id: 5, boardId: 1, name: 'Bollette', type: 'EXPENSE' }]
  return pinia
}

describe('GoalsPanel', () => {
  beforeEach(() => {
    vi.mocked(goalsApi.list).mockReset().mockResolvedValue(GOALS)
    vi.mocked(goalsApi.create).mockReset().mockResolvedValue(GOALS[0]!)
    vi.mocked(goalsApi.remove).mockReset().mockResolvedValue()
  })

  describe('given the goals of the board', () => {
    describe('when a member looks at them', () => {
      it('then scope, validity and shares are listed without edit actions', async () => {
        const pinia: Pinia = setUp('MEMBER')
        const wrapper = mountWithApp(GoalsPanel, { pinia })
        await flushPromises()

        const text = wrapper.text()
        expect(text).toContain('Tutte le uscite')
        expect(text).toContain('Sempre')
        expect(text).toContain('Bollette')
        expect(text).toContain('05/12/2026 – 25/12/2026')
        expect(text).toContain('Giorgio 70%')
        expect(wrapper.find('[data-testid="new-goal"]').exists()).toBe(false)
      })
    })

    describe('when the owner creates a goal', () => {
      it('then the goal is created and the list reloaded', async () => {
        const pinia: Pinia = setUp('OWNER')
        const wrapper = mountWithApp(GoalsPanel, { pinia })
        await flushPromises()
        expect(wrapper.find('[data-testid="new-goal"]').exists()).toBe(true)

        await wrapper.vm.save({
          categoryId: 5,
          validFrom: null,
          validTo: null,
          shares: [
            { accountId: 1, percentage: 60 },
            { accountId: 2, percentage: 40 },
          ],
        })
        await flushPromises()

        expect(goalsApi.create).toHaveBeenCalledWith(1, expect.objectContaining({ categoryId: 5 }))
        expect(goalsApi.list).toHaveBeenCalledTimes(2)
      })
    })

    describe('when the owner deletes a goal', () => {
      it('then it is removed and the list reloaded', async () => {
        const pinia: Pinia = setUp('OWNER')
        const wrapper = mountWithApp(GoalsPanel, { pinia })
        await flushPromises()

        await wrapper.vm.remove(GOALS[1]!)
        await flushPromises()

        expect(goalsApi.remove).toHaveBeenCalledWith(1, 2)
        expect(goalsApi.list).toHaveBeenCalledTimes(2)
      })
    })
  })
})
