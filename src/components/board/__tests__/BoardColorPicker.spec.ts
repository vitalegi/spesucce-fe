import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { ApiError } from '@vitalegi/api-client'
import BoardColorPicker from '../BoardColorPicker.vue'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'
import type { Board, BoardColor } from '@/types/api'

vi.mock('@/api/boards', () => ({
  boardsApi: { updateColor: vi.fn<(b: number, c: BoardColor | null) => Promise<Board>>() },
}))

const BOARD: Board = {
  id: 1,
  name: 'Casa',
  currency: 'EUR',
  role: 'MEMBER',
  createdAt: '',
  color: null,
}

describe('BoardColorPicker', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    const store = useBoardsStore()
    store.boards = [{ ...BOARD }]
    store.currentBoardId = 1
    vi.mocked(boardsApi.updateColor).mockReset()
  })

  describe('given a member of a board without color', () => {
    describe('when the palette is shown', () => {
      it('then all the colors and "none" are offered, with none selected', () => {
        const wrapper = mountWithApp(BoardColorPicker, { pinia, props: { boardId: 1 } })

        const swatches = wrapper.findAll('[data-testid="color-swatch"]')
        expect(swatches).toHaveLength(18)
        expect(wrapper.find('[aria-pressed="true"]').attributes('aria-label')).toBe('Nessun colore')
      })
    })

    describe('when a color is picked', () => {
      it('then it is saved and the board takes it', async () => {
        vi.mocked(boardsApi.updateColor).mockResolvedValue({ ...BOARD, color: 'sky' })
        const wrapper = mountWithApp(BoardColorPicker, { pinia, props: { boardId: 1 } })

        await wrapper.find('[aria-label="Azzurro"]').trigger('click')
        await flushPromises()

        expect(boardsApi.updateColor).toHaveBeenCalledWith(1, 'sky')
        expect(useBoardsStore().currentBoard?.color).toBe('sky')
        expect(wrapper.find('[aria-pressed="true"]').attributes('aria-label')).toBe('Azzurro')
      })
    })
  })

  describe('given a board with a color', () => {
    describe('when "none" is picked', () => {
      it('then the color is removed', async () => {
        useBoardsStore().boards[0]!.color = 'rose'
        vi.mocked(boardsApi.updateColor).mockResolvedValue({ ...BOARD, color: null })
        const wrapper = mountWithApp(BoardColorPicker, { pinia, props: { boardId: 1 } })

        await wrapper.find('[aria-label="Nessun colore"]').trigger('click')
        await flushPromises()

        expect(boardsApi.updateColor).toHaveBeenCalledWith(1, null)
        expect(useBoardsStore().currentBoard?.color).toBeNull()
      })
    })

    describe('when saving fails', () => {
      it('then the error is shown and the color is unchanged', async () => {
        useBoardsStore().boards[0]!.color = 'rose'
        vi.mocked(boardsApi.updateColor).mockRejectedValue(
          new ApiError(400, { error: 'Colore non disponibile' }),
        )
        const wrapper = mountWithApp(BoardColorPicker, { pinia, props: { boardId: 1 } })

        await wrapper.find('[aria-label="Azzurro"]').trigger('click')
        await flushPromises()

        expect(wrapper.find('[data-testid="color-error"]').exists()).toBe(true)
        expect(useBoardsStore().currentBoard?.color).toBe('rose')
      })
    })
  })
})
