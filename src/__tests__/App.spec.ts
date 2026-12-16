import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import ui from '@nuxt/ui/vue-plugin'
import App from '../App.vue'
import { createAppRouter } from '../router'
import { useAuthStore } from '../stores/auth'
import { useBoardsStore } from '../stores/boards'
import { nextTick } from 'vue'

describe('App', () => {
  describe('given the application mounted on the root path', () => {
    let wrapper: VueWrapper

    beforeEach(async () => {
      const pinia = createPinia()
      setActivePinia(pinia)
      vi.spyOn(useAuthStore(), 'refresh').mockResolvedValue(false)
      const router = createAppRouter(createMemoryHistory())
      await router.push('/')
      await router.isReady()

      wrapper = mount(App, {
        global: { plugins: [pinia, router, ui] },
      })
    })

    describe('when it is rendered', () => {
      it('then shows the application name in the menu', () => {
        expect(wrapper.find('[data-testid="app-title"]').text()).toBe('Spesucce')
      })

      it('then shows the home view', () => {
        expect(wrapper.find('[data-testid="home-view"]').exists()).toBe(true)
      })

      it('then the top bar is neutral without a colored board', () => {
        expect(wrapper.find('header').classes()).not.toContain('tinted')
      })
    })

    describe('when the current board has a color', () => {
      it('then the top bar is tinted with that color', async () => {
        const boards = useBoardsStore()
        boards.boards = [
          { id: 1, name: 'Casa', currency: 'EUR', role: 'OWNER', createdAt: '', color: 'violet' },
        ]
        boards.currentBoardId = 1
        await nextTick()

        const header = wrapper.find('header')
        expect(header.classes()).toContain('tinted')
        expect(header.attributes('style')).toContain('var(--color-violet-500)')
      })
    })
  })
})
