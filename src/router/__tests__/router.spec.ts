import { describe, it, expect, beforeEach } from 'vitest'
import { createAppRouter } from '../index'
import { createMemoryHistory, type Router } from 'vue-router'

describe('router', () => {
  describe('given the application router', () => {
    let router: Router

    beforeEach(() => {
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
})
