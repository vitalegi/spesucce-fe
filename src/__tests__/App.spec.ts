import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import App from '../App.vue'
import { createAppRouter } from '../router'
import { useAuthStore } from '../stores/auth'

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
        global: { plugins: [pinia, router, PrimeVue, ToastService, ConfirmationService] },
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
