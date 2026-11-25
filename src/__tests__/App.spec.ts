import { describe, it, expect, beforeEach } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import App from '../App.vue'
import { createAppRouter } from '../router'

describe('App', () => {
  describe('given the application mounted on the root path', () => {
    let wrapper: VueWrapper

    beforeEach(async () => {
      const router = createAppRouter(createMemoryHistory())
      await router.push('/')
      await router.isReady()

      wrapper = mount(App, {
        global: { plugins: [createPinia(), router, PrimeVue] },
      })
    })

    describe('when it is rendered', () => {
      it('then shows the application name in the menu', () => {
        expect(wrapper.find('[data-testid="app-title"]').text()).toBe('Spesucce')
      })

      it('then shows the home view', () => {
        expect(wrapper.find('[data-testid="home-view"]').exists()).toBe(true)
      })
    })
  })
})
