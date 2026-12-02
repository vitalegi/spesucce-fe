import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import InviteAcceptView from '../InviteAcceptView.vue'
import { boardsApi } from '@/api/boards'
import { ApiError } from '@vitalegi/api-client'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'
import type { Board } from '@/types/api'

vi.mock('@/api/boards', () => ({
  boardsApi: { acceptInvite: vi.fn<(token: string) => Promise<Board>>() },
}))

const Stub = { template: '<div />' }

describe('InviteAcceptView', () => {
  let pinia: Pinia
  let router: Router

  beforeEach(async () => {
    pinia = createPinia()
    setActivePinia(pinia)
    sessionStorage.clear()
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/invite/:token', name: 'invite', component: InviteAcceptView, props: true },
        { path: '/boards/:boardId/entries', name: 'entries', component: Stub },
      ],
    })
    await router.push('/invite/tok-123')
    vi.mocked(boardsApi.acceptInvite).mockReset()
  })

  describe('given an authenticated user and a valid invite', () => {
    describe('when the view is opened', () => {
      it('then the invite is accepted and the board entries are opened', async () => {
        useAuthStore().accessToken = 'at'
        vi.mocked(boardsApi.acceptInvite).mockResolvedValue({
          id: 7,
          name: 'Casa',
          currency: 'EUR',
          role: 'MEMBER',
          createdAt: '',
        })

        mountWithApp(InviteAcceptView, { router, pinia, props: { token: 'tok-123' } })
        await flushPromises()

        expect(boardsApi.acceptInvite).toHaveBeenCalledWith('tok-123')
        expect(useBoardsStore().boards.map((b) => b.id)).toContain(7)
        expect(router.currentRoute.value.fullPath).toBe('/boards/7/entries')
      })
    })
  })

  describe('given an expired invite', () => {
    describe('when the view is opened', () => {
      it('then an explanatory message is shown', async () => {
        useAuthStore().accessToken = 'at'
        vi.mocked(boardsApi.acceptInvite).mockRejectedValue(new ApiError(410, null))

        const wrapper = mountWithApp(InviteAcceptView, {
          router,
          pinia,
          props: { token: 'tok-123' },
        })
        await flushPromises()

        expect(wrapper.text()).toContain('scaduto o già utilizzato')
      })
    })
  })

  describe('given an anonymous user', () => {
    describe('when the view is opened', () => {
      it('then the invite is not accepted and login reopens it afterwards', async () => {
        const login = vi.spyOn(useAuthStore(), 'login').mockResolvedValue()
        const wrapper = mountWithApp(InviteAcceptView, {
          router,
          pinia,
          props: { token: 'tok-123' },
        })
        await flushPromises()

        await wrapper.find('button').trigger('click')

        expect(boardsApi.acceptInvite).not.toHaveBeenCalled()
        expect(login).toHaveBeenCalledWith({ redirectTo: '/invite/tok-123' })
      })
    })
  })
})
