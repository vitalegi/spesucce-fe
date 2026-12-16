import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { ApiError } from '@vitalegi/api-client'
import ProfileView from '../ProfileView.vue'
import { usersApi } from '@/api/users'
import { useAuthStore, type AuthUser } from '@/stores/auth'
import { mountWithApp } from '@/test/mount'

vi.mock('@/api/users', () => ({
  usersApi: { updateMe: vi.fn<(displayName: string) => Promise<AuthUser>>() },
}))

const USER: AuthUser = { id: 1, sub: 's-1', username: 'carla', displayName: 'carla' }

describe('ProfileView', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    useAuthStore().user = { ...USER }
    vi.mocked(usersApi.updateMe).mockReset()
  })

  describe('given the logged user', () => {
    describe('when the profile is shown', () => {
      it('then the username and the current display name are shown', () => {
        const wrapper = mountWithApp(ProfileView, { pinia })

        expect(wrapper.text()).toContain('carla')
        const input = wrapper.find('[data-testid="display-name"]').element as HTMLInputElement
        expect(input.value).toBe('carla')
      })
    })

    describe('when a new display name is saved', () => {
      it('then it is sent to the backend and becomes the current user name', async () => {
        vi.mocked(usersApi.updateMe).mockResolvedValue({ ...USER, displayName: 'Carla Rossi' })
        const wrapper = mountWithApp(ProfileView, { pinia })
        await wrapper.find('[data-testid="display-name"]').setValue('Carla Rossi')

        await wrapper.find('form').trigger('submit')
        await flushPromises()

        expect(usersApi.updateMe).toHaveBeenCalledWith('Carla Rossi')
        expect(useAuthStore().user?.displayName).toBe('Carla Rossi')
      })
    })

    describe('when the backend rejects the name', () => {
      it('then the error is shown and the user is unchanged', async () => {
        vi.mocked(usersApi.updateMe).mockRejectedValue(
          new ApiError(400, { error: 'Nome troppo lungo' }),
        )
        const wrapper = mountWithApp(ProfileView, { pinia })
        await wrapper.find('[data-testid="display-name"]').setValue('x')

        await wrapper.find('form').trigger('submit')
        await flushPromises()

        expect(wrapper.find('[data-testid="profile-error"]').exists()).toBe(true)
        expect(useAuthStore().user?.displayName).toBe('carla')
      })
    })
  })
})
