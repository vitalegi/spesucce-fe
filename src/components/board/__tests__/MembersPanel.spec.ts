import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import MembersPanel from '../MembersPanel.vue'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'
import type { BoardMember, BoardRole, Invite } from '@/types/api'

vi.mock('@/api/boards', () => ({
  boardsApi: {
    members: vi.fn<(boardId: number) => Promise<BoardMember[]>>(),
    removeMember: vi.fn<(boardId: number, userId: number) => Promise<void>>(),
    createInvite: vi.fn<(boardId: number) => Promise<Invite>>(),
  },
}))

const MEMBERS: BoardMember[] = [
  { userId: 1, username: 'alice', displayName: 'alice', role: 'OWNER', joinedAt: '' },
  { userId: 2, username: 'bob', displayName: 'Roberto', role: 'MEMBER', joinedAt: '' },
]

function givenCurrentBoard(role: BoardRole) {
  const store = useBoardsStore()
  store.boards = [{ id: 10, name: 'Casa', currency: 'EUR', role, createdAt: '' }]
  store.currentBoardId = 10
}

describe('MembersPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    vi.mocked(boardsApi.members).mockResolvedValue(MEMBERS)
    vi.mocked(boardsApi.removeMember).mockResolvedValue()
    vi.mocked(boardsApi.createInvite).mockResolvedValue({
      token: 'tok-123',
      expiresAt: '2026-12-02T10:00:00Z',
    })
  })

  describe('given the owner of the board', () => {
    beforeEach(() => givenCurrentBoard('OWNER'))

    describe('when the panel is shown', () => {
      it('then lists the members by display name with their role', async () => {
        const wrapper = mountWithApp(MembersPanel, { pinia, props: { boardId: 10 } })
        await flushPromises()

        const rows = wrapper.findAll('li')
        expect(rows.map((r) => r.text())).toEqual([
          expect.stringMatching(/alice.*Owner/),
          expect.stringMatching(/Roberto.*Membro/),
        ])
      })
    })

    describe('when an invite is generated', () => {
      it('then the invite link is shown', async () => {
        const wrapper = mountWithApp(MembersPanel, { pinia, props: { boardId: 10 } })
        await flushPromises()

        await wrapper.find('[data-testid="create-invite"]').trigger('click')
        await flushPromises()

        expect(boardsApi.createInvite).toHaveBeenCalledWith(10)
        const link = wrapper.find('[data-testid="invite-link"]').element as HTMLInputElement
        expect(link.value).toBe(`${window.location.origin}/invite/tok-123`)
      })
    })

    describe('when a member is removed', () => {
      it('then the member disappears from the list', async () => {
        const wrapper = mountWithApp(MembersPanel, { pinia, props: { boardId: 10 } })
        await flushPromises()
        vi.mocked(boardsApi.members).mockResolvedValue([MEMBERS[0]!])

        await wrapper.vm.remove(MEMBERS[1]!)
        await flushPromises()

        expect(boardsApi.removeMember).toHaveBeenCalledWith(10, 2)
        expect(wrapper.text()).not.toContain('Roberto')
      })
    })
  })

  describe('given a member of the board', () => {
    beforeEach(() => givenCurrentBoard('MEMBER'))

    describe('when the panel is shown', () => {
      it('then invites and removals are not offered', async () => {
        const wrapper = mountWithApp(MembersPanel, { pinia, props: { boardId: 10 } })
        await flushPromises()

        expect(wrapper.find('[data-testid="create-invite"]').exists()).toBe(false)
        expect(wrapper.find('[data-testid="remove-member"]').exists()).toBe(false)
      })
    })
  })
})
