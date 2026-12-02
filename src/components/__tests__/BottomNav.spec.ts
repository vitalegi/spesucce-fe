import { describe, it, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import BottomNav from '../BottomNav.vue'
import { createAppRouter } from '@/router'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'

describe('BottomNav', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.accessToken = 'token'
    auth.refresh = async () => true
    const boards = useBoardsStore()
    boards.boards = [{ id: 4, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 4
  })

  describe('given the recurrences page of the current board', () => {
    describe('when the bar is shown', () => {
      it('then it links every section of the board and marks Ricorrenze as current', async () => {
        const router = createAppRouter(createMemoryHistory())
        await router.push('/boards/4/recurrences')
        const wrapper = mountWithApp(BottomNav, { pinia, router })
        await flushPromises()

        const links = wrapper.findAll('a')
        expect(links.map((l) => l.attributes('href'))).toEqual([
          '/boards/4/entries',
          '/boards/4/recurrences',
          '/boards/4/transfers',
          '/boards/4/stats',
          '/boards/4/goals',
          '/boards/4/settings',
        ])
        expect(router.currentRoute.value.name).toBe('recurrences')
        expect(links[1]!.attributes('aria-current')).toBe('page')
        expect(links[0]!.attributes('aria-current')).toBeUndefined()
      })
    })
  })

  describe('given no current board', () => {
    describe('when the bar is rendered', () => {
      it('then nothing is shown', async () => {
        useBoardsStore().currentBoardId = null
        const router = createAppRouter(createMemoryHistory())
        await router.push('/boards')
        const wrapper = mountWithApp(BottomNav, { pinia, router })
        await flushPromises()

        expect(wrapper.find('nav').exists()).toBe(false)
      })
    })
  })
})
