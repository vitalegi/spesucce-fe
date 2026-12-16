import { describe, it, expect, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import BoardSwitcher from '../BoardSwitcher.vue'
import { useBoardsStore } from '@/stores/boards'

const Stub = { template: '<div />' }

describe('BoardSwitcher', () => {
  let router: Router

  beforeEach(async () => {
    setActivePinia(createPinia())
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/boards/:boardId/entries', name: 'entries', component: Stub },
        { path: '/boards/:boardId/settings', name: 'board-settings', component: Stub },
      ],
    })
    await router.push('/boards/1/settings')
    const store = useBoardsStore()
    store.boards = [
      { id: 1, name: 'Casa', currency: 'EUR', role: 'OWNER', createdAt: '' },
      { id: 2, name: 'Viaggi', currency: 'EUR', role: 'MEMBER', createdAt: '' },
    ]
    store.currentBoardId = 1
  })

  describe('given the current board has a color', () => {
    describe('when the switcher is shown', () => {
      it('then the color dot is shown next to the board name', () => {
        useBoardsStore().boards[0]!.color = 'rose'

        const wrapper = mount(BoardSwitcher, { global: { plugins: [router, ui] } })

        expect(wrapper.find('[data-testid="board-color-dot"]').classes()).toContain('bg-rose-500')
      })
    })
  })

  describe('given the user is on the settings of a board', () => {
    describe('when another board is chosen', () => {
      it('then the same section of the new board is opened', async () => {
        const wrapper = mount(BoardSwitcher, { global: { plugins: [router, ui] } })

        await wrapper.vm.onChange(2)
        await flushPromises()

        expect(router.currentRoute.value.fullPath).toBe('/boards/2/settings')
        expect(useBoardsStore().currentBoardId).toBe(2)
      })
    })
  })

  describe('given the user is outside a board section', () => {
    describe('when a board is chosen', () => {
      it('then the entries of that board are opened', async () => {
        router.addRoute({ path: '/altro', name: 'altro', component: Stub })
        await router.push('/altro')
        const wrapper = mount(BoardSwitcher, { global: { plugins: [router, ui] } })

        await wrapper.vm.onChange(2)
        await flushPromises()

        expect(router.currentRoute.value.fullPath).toBe('/boards/2/entries')
      })
    })
  })

  describe('given the boards of the user', () => {
    describe('when the switcher is rendered', () => {
      it('then it shows the current board', () => {
        const wrapper = mount(BoardSwitcher, { global: { plugins: [router, ui] } })

        expect(wrapper.text()).toContain('Casa')
      })
    })
  })
})
