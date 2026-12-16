import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import CsvPanel from '../CsvPanel.vue'
import { csvApi } from '@/api/csv'
import { downloadText } from '@/composables/download'
import { ApiError } from '@vitalegi/api-client'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type { BoardRole, CsvExportKind, ImportFormat, ImportResult } from '@/types/api'

vi.mock('@/api/csv', () => ({
  csvApi: {
    exportCsv: vi.fn<(b: number, kind: CsvExportKind) => Promise<string>>(),
    importText: vi.fn<(b: number, f: ImportFormat, text: string) => Promise<ImportResult>>(),
  },
}))
vi.mock('@/composables/download', () => ({
  downloadText: vi.fn<(name: string, text: string, type: string) => void>(),
}))
vi.mock('@/apiClient', () => ({
  ApiError: class extends Error {
    constructor(
      public readonly status: number,
      public readonly body: unknown,
    ) {
      super(`Errore API: ${status}`)
    }
  },
}))

const RESULT: ImportResult = {
  entries: 2,
  transfers: 0,
  createdAccounts: 1,
  createdCategories: 2,
  createdTags: 0,
}

function setUp(role: BoardRole): Pinia {
  const pinia = createPinia()
  setActivePinia(pinia)
  const boards = useBoardsStore()
  boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role, createdAt: '' }]
  boards.currentBoardId = 1
  useRegistryStore().boardId = 1
  return pinia
}

describe('CsvPanel', () => {
  beforeEach(() => {
    vi.mocked(csvApi.exportCsv).mockReset().mockResolvedValue('date;account\n')
    vi.mocked(csvApi.importText).mockReset().mockResolvedValue(RESULT)
    vi.mocked(downloadText).mockReset()
  })

  describe('given a member', () => {
    describe('when entries are exported', () => {
      it('then the CSV is downloaded and the import is not offered', async () => {
        const wrapper = mountWithApp(CsvPanel, { pinia: setUp('MEMBER') })

        await wrapper.vm.exportCsv('entries')
        await flushPromises()

        expect(csvApi.exportCsv).toHaveBeenCalledWith(1, 'entries')
        expect(downloadText).toHaveBeenCalledWith(
          'casa-movimenti.csv',
          'date;account\n',
          'text/csv;charset=utf-8',
        )
        expect(wrapper.find('[data-testid="csv-import"]').exists()).toBe(false)
      })
    })
  })

  describe('given the owner', () => {
    describe('when the import formats are listed', () => {
      it('then only the Spesucce formats are offered', () => {
        const wrapper = mountWithApp(CsvPanel, { pinia: setUp('OWNER') })

        const items = wrapper.findComponent({ name: 'Select' }).props('items') as {
          value: string
        }[]
        expect(items.map((f) => f.value)).toEqual(['entries', 'transfers'])
      })
    })
  })

  describe('given the owner with pasted entries', () => {
    describe('when they are imported', () => {
      it('then the result with created references is shown and the text cleared', async () => {
        const wrapper = mountWithApp(CsvPanel, { pinia: setUp('OWNER') })
        wrapper.vm.text = '2023-01-06;Conto;Bollette;EXPENSE;50.15;Gas;;'

        await wrapper.vm.runImport()
        await flushPromises()

        expect(csvApi.importText).toHaveBeenCalledWith(
          1,
          'entries',
          '2023-01-06;Conto;Bollette;EXPENSE;50.15;Gas;;',
        )
        const text = wrapper.text()
        expect(text).toContain('2 movimenti')
        expect(text).toContain('2 categorie')
        expect(wrapper.vm.text).toBe('')
      })
    })
  })

  describe('given rows with errors', () => {
    describe('when they are imported', () => {
      it('then each wrong line is listed and the text is kept', async () => {
        vi.mocked(csvApi.importText).mockRejectedValue(
          new ApiError(400, {
            error: 'File non valido',
            errors: [{ line: 2, message: 'Data non valida' }],
          }),
        )
        const wrapper = mountWithApp(CsvPanel, { pinia: setUp('OWNER') })
        wrapper.vm.text = 'riga'

        await wrapper.vm.runImport()
        await flushPromises()

        expect(wrapper.text()).toContain('Riga 2: Data non valida')
        expect(wrapper.vm.text).toBe('riga')
      })
    })
  })
})
