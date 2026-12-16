import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createAppRouter } from '../index'
import { createMemoryHistory, type Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { setOnline } from '@/offline/network'
import { clearOfflineData, rememberUser } from '@/offline/storage'

describe('router', () => {
  describe('given the application router', () => {
    let router: Router

    beforeEach(() => {
      setActivePinia(createPinia())
      vi.spyOn(useAuthStore(), 'refresh').mockResolvedValue(false)
      router = createAppRouter(createMemoryHistory())
    })

    describe('when navigating to the root path', () => {
      beforeEach(async () => {
        await router.push('/')
      })

      it('then resolves the home route', () => {
        expect(router.currentRoute.value.name).toBe('home')
      })
    })

    describe('when navigating to an unknown path', () => {
      beforeEach(async () => {
        await router.push('/non-esiste')
      })

      it('then resolves the not-found route', () => {
        expect(router.currentRoute.value.name).toBe('not-found')
      })
    })
  })

  describe('given an anonymous user', () => {
    let router: Router

    beforeEach(() => {
      setActivePinia(createPinia())
      vi.spyOn(useAuthStore(), 'refresh').mockResolvedValue(false)
      router = createAppRouter(createMemoryHistory())
    })

    describe('when navigating to a protected route', () => {
      beforeEach(async () => {
        router.addRoute({
          path: '/protetta',
          name: 'protetta',
          component: { template: '<div />' },
          meta: { requiresAuth: true },
        })
        await router.push('/protetta')
      })

      it('then is redirected to home', () => {
        expect(router.currentRoute.value.name).toBe('home')
      })
    })

    describe('when navigating to the profile', () => {
      it('then is redirected to home because the profile needs a session', async () => {
        await router.push('/profile')

        expect(router.currentRoute.value.name).toBe('home')
      })
    })
  })

  describe('given an authenticated user', () => {
    let router: Router

    beforeEach(() => {
      setActivePinia(createPinia())
      const auth = useAuthStore()
      vi.spyOn(auth, 'refresh').mockImplementation(async () => {
        auth.accessToken = 'at'
        return true
      })
      router = createAppRouter(createMemoryHistory())
    })

    describe('when navigating to a protected route', () => {
      beforeEach(async () => {
        router.addRoute({
          path: '/protetta',
          name: 'protetta',
          component: { template: '<div />' },
          meta: { requiresAuth: true },
        })
        await router.push('/protetta')
      })

      it('then the route is reached', () => {
        expect(router.currentRoute.value.name).toBe('protetta')
      })
    })

    describe('when navigating to the profile', () => {
      it('then the profile route is reached', async () => {
        await router.push('/profile')

        expect(router.currentRoute.value.name).toBe('profile')
      })
    })
  })

  describe('given a user who signed in on this device and the app reopened without network (FE-19)', () => {
    let router: Router

    beforeEach(() => {
      localStorage.clear()
      rememberUser({ id: 1, sub: 'giorgio', username: 'giorgio' })
      setOnline(false)
      setActivePinia(createPinia())
      vi.spyOn(useAuthStore(), 'refresh').mockRejectedValue(new TypeError('Failed to fetch'))
      router = createAppRouter(createMemoryHistory())
      router.addRoute({
        path: '/protetta',
        name: 'protetta',
        component: { template: '<div />' },
        meta: { requiresAuth: true },
      })
    })

    describe('when a protected page is opened', () => {
      it('then it opens in offline mode instead of going back to home', async () => {
        await router.push('/protetta')

        expect(router.currentRoute.value.name).toBe('protetta')
      })
    })

    describe('when the user had signed out (offline data cleared)', () => {
      it('then the protected page is not reachable', async () => {
        clearOfflineData()

        await router.push('/protetta')

        expect(router.currentRoute.value.name).toBe('home')
        setOnline(true)
      })
    })
  })
})
