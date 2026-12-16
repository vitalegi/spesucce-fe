import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import BoardsView from '../BoardsView.vue'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'
import type { Board, BoardRequest } from '@/types/api'

vi.mock('@/api/boards', () => ({
  boardsApi: { create: vi.fn<(r: BoardRequest) => Promise<Board>>() },
}))

const Stub = { template: '<div />' }

describe('BoardsView', () => {
  let pinia: Pinia
  let router: Router

  beforeEach(async () => {
    pinia = createPinia()
    setActivePinia(pinia)
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/boards', name: 'boards', component: BoardsView },
        { path: '/boards/:boardId/entries', name: 'entries', component: Stub },
      ],
    })
    await router.push('/boards')
    vi.mocked(boardsApi.create).mockReset()
  })

  describe('given the user has boards', () => {
    describe('when the view is rendered', () => {
      it('then lists them with the role', () => {
        useBoardsStore().boards = [
          { id: 1, name: 'Casa', currency: 'EUR', role: 'OWNER', createdAt: '' },
          { id: 2, name: 'Viaggi', currency: 'CHF', role: 'MEMBER', createdAt: '' },
        ]

        const wrapper = mountWithApp(BoardsView, { router, pinia })

        const rows = wrapper.findAll('.board-list li')
        expect(rows[0]!.text()).toMatch(/Casa.*Owner/)
        expect(rows[1]!.text()).toMatch(/Viaggi.*Membro/)
        expect(rows[1]!.find('a').attributes('href')).toBe('/boards/2/entries')
      })

      it('then each board shows the color chosen by the user', () => {
        useBoardsStore().boards = [
          { id: 1, name: 'Casa', currency: 'EUR', role: 'OWNER', createdAt: '', color: 'sky' },
          { id: 2, name: 'Viaggi', currency: 'CHF', role: 'MEMBER', createdAt: '', color: null },
        ]

        const wrapper = mountWithApp(BoardsView, { router, pinia })

        const rows = wrapper.findAll('.board-list li')
        expect(rows[0]!.find('[data-testid="board-color-dot"]').classes()).toContain('bg-sky-500')
        expect(rows[1]!.find('[data-testid="board-color-dot"]').exists()).toBe(false)
      })
    })
  })

  describe('given a valid new board', () => {
    describe('when the form is submitted', () => {
      it('then the board is created, selected and its entries are opened', async () => {
        vi.mocked(boardsApi.create).mockResolvedValue({
          id: 5,
          name: 'Nuova',
          currency: 'EUR',
          role: 'OWNER',
          createdAt: '',
        })
        const wrapper = mountWithApp(BoardsView, { router, pinia })

        await wrapper.find('[data-testid="new-board-name"]').setValue('Nuova')
        await wrapper.find('form').trigger('submit')
        await flushPromises()

        expect(boardsApi.create).toHaveBeenCalledWith({
          name: 'Nuova',
          currency: 'EUR',
          features: { goals: true },
        })
        expect(useBoardsStore().currentBoardId).toBe(5)
        expect(router.currentRoute.value.fullPath).toBe('/boards/5/entries')
      })
    })
  })

  describe('given an empty name', () => {
    describe('when the form is submitted', () => {
      it('then nothing is created', async () => {
        const wrapper = mountWithApp(BoardsView, { router, pinia })

        await wrapper.find('form').trigger('submit')
        await flushPromises()

        expect(boardsApi.create).not.toHaveBeenCalled()
      })
    })
  })

  describe('given the goals feature is not wanted', () => {
    describe('when the board is created', () => {
      it('then it is created with goals disabled', async () => {
        vi.mocked(boardsApi.create).mockResolvedValue({
          id: 5,
          name: 'Nuova',
          currency: 'EUR',
          role: 'OWNER',
          createdAt: '',
          features: { goals: false },
        })
        const wrapper = mountWithApp(BoardsView, { router, pinia })

        await wrapper.find('[data-testid="new-board-name"]').setValue('Nuova')
        await wrapper.find('[data-testid="feature-goals"]').trigger('click')
        await wrapper.find('form').trigger('submit')
        await flushPromises()

        expect(boardsApi.create).toHaveBeenCalledWith(
          expect.objectContaining({ features: { goals: false } }),
        )
      })
    })
  })
})
