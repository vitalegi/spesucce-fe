import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import CategoriesPanel from '../CategoriesPanel.vue'
import TagsPanel from '../TagsPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'

describe('CategoriesPanel and TagsPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'OWNER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.boardId = 1
    registry.categories = [
      { id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' },
      { id: 6, boardId: 1, name: 'Stipendio', type: 'INCOME' },
    ]
    registry.tags = [{ id: 9, boardId: 1, name: 'vacanza' }]
  })

  describe('given categories of both types', () => {
    describe('when the panel is shown', () => {
      it('then expenses and incomes are listed separately', () => {
        const wrapper = mountWithApp(CategoriesPanel, { pinia })

        expect(wrapper.find('[data-testid="categories-EXPENSE"]').text()).toContain('Spesa')
        expect(wrapper.find('[data-testid="categories-INCOME"]').text()).toContain('Stipendio')
      })
    })

    describe('when a new income category is submitted', () => {
      it('then it is created with the INCOME type', async () => {
        const create = vi.spyOn(useRegistryStore(), 'createCategory').mockResolvedValue()
        const wrapper = mountWithApp(CategoriesPanel, { pinia })

        await wrapper.find('[data-testid="new-category-INCOME"]').setValue('Bonus')
        await wrapper.vm.addCategory('INCOME')
        await flushPromises()

        expect(create).toHaveBeenCalledWith('Bonus', 'INCOME')
      })
    })
  })

  describe('given the tags of the board', () => {
    describe('when a new tag is submitted', () => {
      it('then it is created', async () => {
        const create = vi.spyOn(useRegistryStore(), 'createTag').mockResolvedValue()
        const wrapper = mountWithApp(TagsPanel, { pinia })

        await wrapper.find('[data-testid="new-tag-name"]').setValue('auto')
        await wrapper.vm.addTag()
        await flushPromises()

        expect(create).toHaveBeenCalledWith('auto')
        expect(
          (wrapper.find('[data-testid="new-tag-name"]').element as HTMLInputElement).value,
        ).toBe('')
      })
    })
  })

  describe('given the owner', () => {
    describe('when a category is archived and another restored', () => {
      it('then the archive state is changed for each', async () => {
        const registry = useRegistryStore()
        registry.categories[1]!.archived = true
        const archive = vi.spyOn(registry, 'archiveCategory').mockResolvedValue()
        const wrapper = mountWithApp(CategoriesPanel, { pinia })

        await wrapper.find('[data-testid="archive-category-5"]').trigger('click')
        await wrapper.find('[data-testid="restore-category-6"]').trigger('click')
        await flushPromises()

        expect(archive).toHaveBeenNthCalledWith(1, 5, true)
        expect(archive).toHaveBeenNthCalledWith(2, 6, false)
        expect(wrapper.find('[data-testid="categories-INCOME"]').text()).toContain('archiviata')
      })
    })
  })
})
