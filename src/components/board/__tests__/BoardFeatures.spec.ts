import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import BoardGeneralPanel from '../BoardGeneralPanel.vue'
import { boardsApi } from '@/api/boards'
import { ApiError } from '@/apiClient'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'
import type { Board, BoardFeaturesRequest, BoardRole } from '@/types/api'

const confirmRequire = vi.hoisted(() =>
  vi.fn<(options: { message: string; accept: () => void; reject?: () => void }) => void>(),
)
vi.mock('primevue/useconfirm', () => ({ useConfirm: () => ({ require: confirmRequire }) }))

vi.mock('@/api/boards', () => ({
  boardsApi: {
    updateFeatures: vi.fn<(b: number, r: BoardFeaturesRequest) => Promise<Board>>(),
  },
}))

const board = (role: BoardRole, goals: boolean): Board => ({
  id: 1,
  name: 'Casa',
  currency: 'EUR',
  role,
  createdAt: '',
  features: { goals },
})

describe('BoardGeneralPanel features', () => {
  let pinia: Pinia

  function givenBoard(role: BoardRole, goals = true) {
    pinia = createPinia()
    setActivePinia(pinia)
    const store = useBoardsStore()
    store.boards = [board(role, goals)]
    store.currentBoardId = 1
    return store
  }

  beforeEach(() => {
    confirmRequire.mockReset()
    vi.mocked(boardsApi.updateFeatures).mockReset()
  })

  describe('given goals without data', () => {
    describe('when the owner disables them', () => {
      it('then they are disabled without asking', async () => {
        const store = givenBoard('OWNER')
        vi.mocked(boardsApi.updateFeatures).mockResolvedValue(board('OWNER', false))
        const wrapper = mountWithApp(BoardGeneralPanel, { pinia, props: { boardId: 1 } })

        await wrapper.vm.setGoals(false)
        await flushPromises()

        expect(boardsApi.updateFeatures).toHaveBeenCalledWith(1, { goals: false })
        expect(confirmRequire).not.toHaveBeenCalled()
        expect(store.currentBoard?.features?.goals).toBe(false)
      })
    })
  })

  describe('given goals with data', () => {
    describe('when the owner disables them and confirms the warning', () => {
      it('then the warning tells how many goals are deleted and the change is confirmed', async () => {
        const store = givenBoard('OWNER')
        vi.mocked(boardsApi.updateFeatures)
          .mockRejectedValueOnce(new ApiError(409, { message: 'x', goals: 3 }))
          .mockResolvedValueOnce(board('OWNER', false))
        const wrapper = mountWithApp(BoardGeneralPanel, { pinia, props: { boardId: 1 } })

        await wrapper.vm.setGoals(false)
        await flushPromises()
        expect(confirmRequire.mock.calls[0]![0].message).toContain('3 obiettivi')
        confirmRequire.mock.calls[0]![0].accept()
        await flushPromises()

        expect(boardsApi.updateFeatures).toHaveBeenLastCalledWith(1, {
          goals: false,
          confirmDataLoss: true,
        })
        expect(store.currentBoard?.features?.goals).toBe(false)
      })
    })

    describe('when the owner refuses the warning', () => {
      it('then goals stay enabled', async () => {
        const store = givenBoard('OWNER')
        vi.mocked(boardsApi.updateFeatures).mockRejectedValueOnce(
          new ApiError(409, { message: 'x', goals: 1 }),
        )
        const wrapper = mountWithApp(BoardGeneralPanel, { pinia, props: { boardId: 1 } })

        await wrapper.vm.setGoals(false)
        await flushPromises()
        confirmRequire.mock.calls[0]![0].reject!()
        await flushPromises()

        expect(boardsApi.updateFeatures).toHaveBeenCalledTimes(1)
        expect(wrapper.vm.goalsEnabled).toBe(true)
        expect(store.currentBoard?.features?.goals).toBe(true)
      })
    })
  })

  describe('given a member', () => {
    describe('when the panel is shown', () => {
      it('then the features cannot be changed', () => {
        givenBoard('MEMBER')

        const wrapper = mountWithApp(BoardGeneralPanel, { pinia, props: { boardId: 1 } })

        expect(
          wrapper.find('[data-testid="feature-goals"] input').attributes('disabled'),
        ).toBeDefined()
      })
    })
  })
})
