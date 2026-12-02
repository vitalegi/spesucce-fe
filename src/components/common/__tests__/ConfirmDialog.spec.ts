import { describe, it, expect, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import ConfirmDialog from '../ConfirmDialog.vue'
import { resolveConfirm, useConfirm } from '@/composables/confirm'
import { inBody, mountWithApp } from '@/test/mount'

describe('ConfirmDialog', () => {
  afterEach(() => resolveConfirm(false))

  describe('given a confirmation requested from inside another modal (e.g. delete a recurrence)', () => {
    describe('when it is shown', () => {
      it('then it is layered above the other modals, whatever their order in the page', async () => {
        mountWithApp(ConfirmDialog, { pinia: createPinia() })
        useConfirm().require({ header: 'Eliminare?', message: 'Internet', accept: () => {} })
        await flushPromises()

        const content = inBody().find('[data-slot="content"]')
        const overlay = inBody().find('[data-slot="overlay"]')
        expect(content.classes()).toContain('z-[60]')
        expect(overlay.classes()).toContain('z-[60]')
      })
    })
  })
})
