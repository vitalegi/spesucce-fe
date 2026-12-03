import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import OfflineBanner from '../OfflineBanner.vue'
import { setOnline } from '@/offline/network'
import { rememberUser } from '@/offline/storage'
import { useAuthStore } from '@/stores/auth'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { mountWithApp } from '@/test/mount'

describe('OfflineBanner', () => {
  let pinia: Pinia

  beforeEach(() => {
    localStorage.clear()
    rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
    pinia = createPinia()
    setActivePinia(pinia)
  })
  afterEach(() => setOnline(true))

  describe('given no network and two operations in the queue', () => {
    describe('when the banner is shown', () => {
      it('then it says the app is offline and how many operations wait', () => {
        setOnline(false)
        useOfflineQueue().enqueue('entry', 1, {} as never)
        useOfflineQueue().enqueue('transfer', 1, {} as never)

        const wrapper = mountWithApp(OfflineBanner, { pinia })

        expect(wrapper.text()).toContain('Sei offline')
        expect(wrapper.text()).toContain('2 operazioni da inviare')
      })
    })
  })

  describe('given the network is back but the session could not be restored', () => {
    describe('when the banner is shown', () => {
      it('then it asks to sign in to send the queue', async () => {
        useOfflineQueue().enqueue('entry', 1, {} as never)
        const login = vi.spyOn(useAuthStore(), 'login').mockResolvedValue()

        const wrapper = mountWithApp(OfflineBanner, { pinia })
        await wrapper.find('[data-testid="offline-login"]').trigger('click')

        expect(wrapper.text()).toContain('1 operazione da inviare')
        expect(login).toHaveBeenCalled()
      })
    })
  })

  describe('given network and session', () => {
    describe('when the banner is rendered', () => {
      it('then nothing is shown', () => {
        useAuthStore().accessToken = 'token'

        const wrapper = mountWithApp(OfflineBanner, { pinia })

        expect(wrapper.find('[data-testid="offline-banner"]').exists()).toBe(false)
      })
    })
  })
})
