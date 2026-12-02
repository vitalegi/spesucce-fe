import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import CallbackView from '../CallbackView.vue'
import { useAuthStore } from '@/stores/auth'

function routerAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/callback', name: 'callback', component: CallbackView },
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/invite/:token', name: 'invite', component: { template: '<div />' } },
    ],
  })
  void router.push(path)
  return router
}

describe('CallbackView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('given a callback URL with an authorization code', () => {
    describe('when the view is mounted', () => {
      it('then the code is exchanged and the user lands on home', async () => {
        const router = routerAt('/callback?code=abc&state=xyz')
        await router.isReady()
        const auth = useAuthStore()
        const handleCallback = vi.spyOn(auth, 'handleCallback').mockResolvedValue(null)
        vi.spyOn(auth, 'startProactiveRefresh').mockImplementation(() => {})

        mount(CallbackView, { global: { plugins: [router, ui] } })
        await flushPromises()

        expect(handleCallback).toHaveBeenCalledWith('abc', 'xyz')
        expect(router.currentRoute.value.name).toBe('home')
      })
    })
  })

  describe('given a login started from an invite link', () => {
    describe('when the callback completes', () => {
      it('then the invite page is reopened', async () => {
        const router = routerAt('/callback?code=abc&state=xyz')
        await router.isReady()
        const auth = useAuthStore()
        vi.spyOn(auth, 'handleCallback').mockResolvedValue('/invite/tok-1')
        vi.spyOn(auth, 'startProactiveRefresh').mockImplementation(() => {})

        mount(CallbackView, { global: { plugins: [router, ui] } })
        await flushPromises()

        expect(router.currentRoute.value.fullPath).toBe('/invite/tok-1')
      })
    })
  })

  describe('given a callback URL without code', () => {
    describe('when the view is mounted', () => {
      it('then an error is shown', async () => {
        const router = routerAt('/callback')
        await router.isReady()

        const wrapper = mount(CallbackView, { global: { plugins: [router, ui] } })
        await flushPromises()

        expect(wrapper.text()).toContain('Codice di autorizzazione mancante')
      })
    })
  })

  describe('given a code rejected by the backend', () => {
    describe('when the view is mounted', () => {
      it('then an error is shown', async () => {
        const router = routerAt('/callback?code=bad')
        await router.isReady()
        vi.spyOn(useAuthStore(), 'handleCallback').mockRejectedValue(new Error('Callback fallito'))

        const wrapper = mount(CallbackView, { global: { plugins: [router, ui] } })
        await flushPromises()

        expect(wrapper.text()).toContain('Accesso non riuscito')
      })
    })
  })
})
