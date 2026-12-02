import { describe, it, expect, vi, afterEach } from 'vitest'
import { confirmState, resolveConfirm, useConfirm } from '../confirm'

describe('confirm', () => {
  afterEach(() => resolveConfirm(false))

  describe('given a pending confirmation', () => {
    describe('when the user accepts', () => {
      it('then only accept runs and the dialog closes', () => {
        const accept = vi.fn<() => void>()
        const reject = vi.fn<() => void>()
        useConfirm().require({ header: 'Eliminare?', message: 'x', accept, reject })

        resolveConfirm(true)

        expect(accept).toHaveBeenCalledOnce()
        expect(reject).not.toHaveBeenCalled()
        expect(confirmState().value).toBeNull()
      })
    })

    describe('when the user cancels or closes the dialog', () => {
      it('then only reject runs', () => {
        const accept = vi.fn<() => void>()
        const reject = vi.fn<() => void>()
        useConfirm().require({ header: 'Eliminare?', message: 'x', accept, reject })

        resolveConfirm(false)

        expect(reject).toHaveBeenCalledOnce()
        expect(accept).not.toHaveBeenCalled()
      })
    })
  })
})
