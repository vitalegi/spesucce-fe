import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useBoardsStore, CURRENT_BOARD_KEY } from '../boards'
import { boardsApi } from '@/api/boards'
import type { Board } from '@/types/api'

vi.mock('@/api/boards', () => ({
  boardsApi: { list: vi.fn<() => Promise<Board[]>>() },
}))

function board(id: number, name: string): Board {
  return { id, name, currency: 'EUR', role: 'OWNER', createdAt: '2026-11-25T10:00:00Z' }
}

describe('boards store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.mocked(boardsApi.list).mockReset()
  })

  describe('given the user has two boards and none was selected before', () => {
    beforeEach(() => {
      vi.mocked(boardsApi.list).mockResolvedValue([board(1, 'Casa'), board(2, 'Viaggi')])
    })

    describe('when boards are loaded', () => {
      it('then the first board becomes current', async () => {
        const store = useBoardsStore()

        await store.load()

        expect(store.boards).toHaveLength(2)
        expect(store.currentBoard?.name).toBe('Casa')
      })
    })
  })

  describe('given a board selected in a previous session', () => {
    beforeEach(() => {
      localStorage.setItem(CURRENT_BOARD_KEY, '2')
      vi.mocked(boardsApi.list).mockResolvedValue([board(1, 'Casa'), board(2, 'Viaggi')])
    })

    describe('when boards are loaded', () => {
      it('then that board is current again', async () => {
        const store = useBoardsStore()

        await store.load()

        expect(store.currentBoard?.name).toBe('Viaggi')
      })
    })
  })

  describe('given a remembered board that no longer exists', () => {
    beforeEach(() => {
      localStorage.setItem(CURRENT_BOARD_KEY, '99')
      vi.mocked(boardsApi.list).mockResolvedValue([board(1, 'Casa')])
    })

    describe('when boards are loaded', () => {
      it('then the first board becomes current', async () => {
        const store = useBoardsStore()

        await store.load()

        expect(store.currentBoard?.id).toBe(1)
      })
    })
  })

  describe('given loaded boards', () => {
    beforeEach(() => {
      vi.mocked(boardsApi.list).mockResolvedValue([board(1, 'Casa'), board(2, 'Viaggi')])
    })

    describe('when a board is selected', () => {
      it('then it becomes current and is remembered', async () => {
        const store = useBoardsStore()
        await store.load()

        store.select(2)

        expect(store.currentBoard?.id).toBe(2)
        expect(localStorage.getItem(CURRENT_BOARD_KEY)).toBe('2')
      })
    })
  })

  describe('given the user has no boards', () => {
    beforeEach(() => {
      vi.mocked(boardsApi.list).mockResolvedValue([])
    })

    describe('when boards are loaded', () => {
      it('then there is no current board', async () => {
        const store = useBoardsStore()

        await store.load()

        expect(store.currentBoard).toBeNull()
      })
    })
  })
})
