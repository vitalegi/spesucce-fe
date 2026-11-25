import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createAppRouter } from '../index'
import { createMemoryHistory, type Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
  })
})
