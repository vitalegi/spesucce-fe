import { defineStore } from 'pinia'
import { boardsApi } from '@/api/boards'
import type { Board } from '@/types/api'

export const CURRENT_BOARD_KEY = 'spesucce.currentBoardId'

function readRemembered(): number | null {
  try {
    const value = localStorage.getItem(CURRENT_BOARD_KEY)
    return value ? Number(value) : null
  } catch {
    return null
  }
}

function remember(boardId: number | null) {
  try {
    if (boardId === null) localStorage.removeItem(CURRENT_BOARD_KEY)
    else localStorage.setItem(CURRENT_BOARD_KEY, String(boardId))
  } catch {
    // storage non disponibile (navigazione privata): la scelta vale solo per la sessione
  }
}

export const useBoardsStore = defineStore('boards', {
  state: () => ({
    boards: [] as Board[],
    currentBoardId: null as number | null,
    loaded: false,
  }),

  getters: {
    currentBoard(state): Board | null {
      return state.boards.find((b) => b.id === state.currentBoardId) ?? null
    },
    isOwner(): boolean {
      return this.currentBoard?.role === 'OWNER'
    },
  },

  actions: {
    async load() {
      this.boards = await boardsApi.list()
      this.loaded = true
      const preferred = this.currentBoardId ?? readRemembered()
      const exists = this.boards.some((b) => b.id === preferred)
      this.select(exists ? (preferred as number) : (this.boards[0]?.id ?? null))
    },

    select(boardId: number | null) {
      this.currentBoardId = boardId
      remember(boardId)
    },

    /** Inserisce o aggiorna una board nell'elenco locale (dopo create/update/accept). */
    upsert(board: Board) {
      const index = this.boards.findIndex((b) => b.id === board.id)
      if (index >= 0) this.boards[index] = board
      else this.boards.push(board)
      this.boards.sort((a, b) => a.name.localeCompare(b.name))
    },

    removeLocal(boardId: number) {
      this.boards = this.boards.filter((b) => b.id !== boardId)
      if (this.currentBoardId === boardId) this.select(this.boards[0]?.id ?? null)
    },
  },
})
