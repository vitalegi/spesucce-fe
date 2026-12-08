import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import CashflowPanel from '../CashflowPanel.vue'
import { cashflowApi } from '@/api/cashflow'
import { useBoardsStore } from '@/stores/boards'
import { mountWithApp } from '@/test/mount'
import type { CashflowCategoryPoint, CashflowPoint } from '@/types/api'

vi.mock('@/api/cashflow', () => ({
  cashflowApi: {
    monthly: vi.fn<(b: number, from: string, to: string) => Promise<CashflowPoint[]>>(),
    byCategory: vi.fn<(b: number, from: string, to: string) => Promise<CashflowCategoryPoint[]>>(),
  },
}))

describe('CashflowPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 25, 12))
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    vi.mocked(cashflowApi.monthly)
      .mockReset()
      .mockResolvedValue([
        { month: '2026-01-01', income: 2000, expense: 150, net: 1850 },
        { month: '2026-02-01', income: 0, expense: 300, net: -300 },
      ])
    vi.mocked(cashflowApi.byCategory).mockReset().mockResolvedValue([])
    localStorage.clear()
  })

  afterEach(() => vi.useRealTimers())

  describe('given the current year', () => {
    describe('when the panel is shown', () => {
      it('then the monthly cashflow of the year is loaded with the running net', async () => {
        const wrapper = mountWithApp(CashflowPanel, { pinia, stubs: { BarChart: true } })
        await flushPromises()

        expect(cashflowApi.monthly).toHaveBeenCalledWith(1, '2026-01-01', '2026-12-31')
        expect(wrapper.text()).toContain('2026')
        expect(wrapper.text()).toMatch(/1\.550,00\s€/)
      })
    })

    describe('when going to the previous year', () => {
      it('then the previous year is loaded', async () => {
        const wrapper = mountWithApp(CashflowPanel, { pinia, stubs: { BarChart: true } })
        await flushPromises()

        wrapper.vm.shiftYear(-1)
        await flushPromises()

        expect(cashflowApi.monthly).toHaveBeenLastCalledWith(1, '2025-01-01', '2025-12-31')
        expect(cashflowApi.byCategory).toHaveBeenLastCalledWith(1, '2025-01-01', '2025-12-31')
      })
    })
  })

  describe('given the expenses by category of the year', () => {
    describe('when the panel is shown', () => {
      it('then they are loaded for the year and shown with the number of categories chosen in Andamento', async () => {
        localStorage.setItem('spesucce.stats.topCategories', '3')

        const wrapper = mountWithApp(CashflowPanel, { pinia, stubs: { BarChart: true } })
        await flushPromises()

        expect(cashflowApi.byCategory).toHaveBeenCalledWith(1, '2026-01-01', '2026-12-31')
        expect(wrapper.vm.topCategories).toBe(3)
        expect(wrapper.find('[data-testid="cashflow-categories"]').exists()).toBe(true)
      })
    })
  })
})
