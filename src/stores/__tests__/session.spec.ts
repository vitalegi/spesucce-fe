import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useSessionStore } from '../session'
import { useAuthStore } from '../auth'
import { setOnline } from '@/offline/network'
import { rememberedUser } from '@/offline/storage'

describe('session store', () => {
  beforeEach(() => {
    localStorage.clear()
    setOnline(true)
    setActivePinia(createPinia())
  })

  describe('given a user who signs in', () => {
    describe('when the user is loaded', () => {
      it('then it is remembered on the device for the offline mode', async () => {
        const session = useSessionStore()
        useAuthStore().accessToken = 'token'
        useAuthStore().user = { id: 7, sub: 'giorgio', username: 'Giorgio', displayName: 'Giorgio' }
        await nextTick()

        expect(rememberedUser()).toEqual({ id: 7, sub: 'giorgio', username: 'Giorgio' })
        expect(session.canUse).toBe(true)
      })
    })
  })

  describe('given a remembered user without a session', () => {
    describe('when the network is missing or comes back', () => {
      it('then the app is usable offline only while there is no network', async () => {
        useAuthStore().user = { id: 7, sub: 'giorgio', username: 'Giorgio', displayName: 'Giorgio' }
        const session = useSessionStore()
        await nextTick()
        useAuthStore().expireSession()

        setOnline(false)
        const offline = session.offlineMode
        setOnline(true)

        expect(offline).toBe(true)
        expect(session.offlineMode).toBe(false)
        expect(session.canUse).toBe(false)
      })
    })
  })

  describe('given a remembered user', () => {
    describe('when the user signs out', () => {
      it('then the device forgets the user and the offline data', async () => {
        useAuthStore().user = { id: 7, sub: 'giorgio', username: 'Giorgio', displayName: 'Giorgio' }
        const session = useSessionStore()
        await nextTick()
        localStorage.setItem('spesucce.offline.giorgio.queue', '[]')

        session.forget()

        expect(rememberedUser()).toBeNull()
        expect(localStorage.getItem('spesucce.offline.giorgio.queue')).toBeNull()
      })
    })
  })
})
