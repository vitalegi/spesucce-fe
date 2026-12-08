import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { defineComponent, h, watch } from 'vue'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import StatsPanel from '../StatsPanel.vue'
import { statsApi } from '@/api/stats'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { mountWithApp } from '@/test/mount'
import type {
  AccountBalance,
  CategoryTrendPoint,
  Granularity,
  Summary,
  TrendPoint,
} from '@/types/api'

vi.mock('@/api/stats', () => ({
  statsApi: {
    summary: vi.fn<(b: number, from?: string, to?: string) => Promise<Summary>>(),
    balances: vi.fn<(b: number, date?: string) => Promise<AccountBalance[]>>(),
    trend: vi.fn<(b: number, from: string, to: string, g: Granularity) => Promise<TrendPoint[]>>(),
    categoryTrend:
      vi.fn<
        (b: number, from: string, to: string, g: Granularity) => Promise<CategoryTrendPoint[]>
      >(),
    balanceTrend:
      vi.fn<(b: number, from: string, to: string, g: Granularity) => Promise<AccountBalance[]>>(),
    firstDate: vi.fn<(b: number) => Promise<string | null>>(),
  },
}))

const SUMMARY: Summary = {
  income: 2000,
  expense: 1250,
  net: 750,
  byCategory: [{ categoryId: 5, categoryType: 'EXPENSE', total: 1250 }],
  byAccount: [
    {
      accountId: 1,
      income: 2000,
      expense: 1250,
      transfersIn: 0,
      transfersOut: 100,
      netExpense: 1350,
    },
  ],
}

describe('StatsPanel', () => {
  let pinia: Pinia

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 25, 12))
    pinia = createPinia()
    setActivePinia(pinia)
    const boards = useBoardsStore()
    boards.boards = [{ id: 1, name: 'Casa', currency: 'EUR', role: 'MEMBER', createdAt: '' }]
    boards.currentBoardId = 1
    const registry = useRegistryStore()
    registry.boardId = 1
    registry.accounts = [{ id: 1, boardId: 1, name: 'Intesa', initialBalance: 0 }]
    registry.categories = [{ id: 5, boardId: 1, name: 'Spesa', type: 'EXPENSE' }]
    vi.mocked(statsApi.summary).mockReset().mockResolvedValue(SUMMARY)
    vi.mocked(statsApi.balances)
      .mockReset()
      .mockResolvedValue([{ date: '2026-11-30', accountId: 1, balance: 4321 }])
    vi.mocked(statsApi.trend).mockReset().mockResolvedValue([])
    vi.mocked(statsApi.categoryTrend).mockReset().mockResolvedValue([])
    localStorage.clear()
    vi.mocked(statsApi.balanceTrend).mockReset().mockResolvedValue([])
    vi.mocked(statsApi.firstDate).mockReset().mockResolvedValue('2025-03-10')
  })

  afterEach(() => vi.useRealTimers())

  const mount = () =>
    mountWithApp(StatsPanel, { pinia, stubs: { BarChart: true, LineChart: true, PieChart: true } })

  /** Ogni aggiornamento di un grafico: vue-chartjs ridisegna a ogni cambio (anche profondo) di data o options. */
  type Reinit = { type: string; labels: string[]; values: number[] }
  const reinits: Reinit[] = []
  const recordingChart = (type: string) =>
    defineComponent({
      props: { data: Object, options: Object },
      setup(props) {
        const record = () => {
          const data = props.data as { labels: string[]; datasets: { data: number[] }[] }
          reinits.push({
            type,
            labels: [...data.labels],
            values: data.datasets.flatMap((d) => d.data),
          })
        }
        watch(() => props.data, record, { deep: true })
        watch(() => props.options, record)
        return () => h('canvas')
      },
    })

  describe('given the default period', () => {
    describe('when the panel is shown', () => {
      it('then the current month is loaded and totals and balances are shown', async () => {
        const wrapper = mount()
        await flushPromises()

        expect(statsApi.summary).toHaveBeenCalledWith(1, '2026-11-01', '2026-11-30')
        expect(statsApi.trend).toHaveBeenCalledWith(1, '2026-11-01', '2026-11-30', 'DAY')
        expect(statsApi.balances).toHaveBeenCalledWith(1, '2026-11-30')
        const text = wrapper.text()
        expect(text).toContain('novembre 2026')
        expect(text).toMatch(/2\.000,00\s€/)
        expect(text).toMatch(/1\.250,00\s€/)
        expect(text).toMatch(/4\.321,00\s€/)
        expect(text).toMatch(/1\.350,00\s€/)
      })
    })
  })

  describe('given the month period', () => {
    describe('when going to the previous period', () => {
      it('then the previous month is loaded', async () => {
        const wrapper = mount()
        await flushPromises()

        wrapper.vm.shift(-1)
        await flushPromises()

        expect(statsApi.summary).toHaveBeenLastCalledWith(1, '2026-10-01', '2026-10-31')
      })
    })
  })

  describe('given the whole history is chosen', () => {
    describe('when the panel reloads', () => {
      it('then the summary has no dates and the charts start from the first movement', async () => {
        const wrapper = mount()
        await flushPromises()

        wrapper.vm.setKind('all')
        await flushPromises()

        expect(statsApi.summary).toHaveBeenLastCalledWith(1, undefined, undefined)
        expect(statsApi.trend).toHaveBeenLastCalledWith(1, '2025-03-10', '2026-11-25', 'MONTH')
        expect(statsApi.balances).toHaveBeenLastCalledWith(1, '2026-11-25')
      })
    })
  })

  describe('given the charts of a month', () => {
    describe('when the period changes to the year', () => {
      it('then each chart is updated once, directly with the data of the new period', async () => {
        vi.mocked(statsApi.categoryTrend).mockResolvedValue([
          {
            periodStart: '2026-11-03',
            categoryId: 5,
            categoryType: 'EXPENSE',
            income: 0,
            expense: 9,
          },
        ])
        const wrapper = mountWithApp(StatsPanel, {
          pinia,
          stubs: {
            BarChart: recordingChart('bar'),
            LineChart: recordingChart('line'),
            PieChart: recordingChart('pie'),
          },
        })
        await flushPromises()
        reinits.length = 0
        vi.mocked(statsApi.summary).mockResolvedValue({
          ...SUMMARY,
          byCategory: [{ categoryId: 5, categoryType: 'EXPENSE', total: 40 }],
        })
        vi.mocked(statsApi.trend).mockResolvedValue([
          { periodStart: '2026-01-01', income: 100, expense: 40 },
        ])
        vi.mocked(statsApi.categoryTrend).mockResolvedValue([
          {
            periodStart: '2026-01-01',
            categoryId: 5,
            categoryType: 'EXPENSE',
            income: 0,
            expense: 40,
          },
        ])
        vi.mocked(statsApi.balanceTrend).mockResolvedValue([
          { date: '2026-01-31', accountId: 1, balance: 60 },
        ])

        wrapper.vm.setKind('year')
        await flushPromises()

        expect(reinits).toEqual([
          { type: 'pie', labels: ['Spesa'], values: [40] },
          { type: 'bar', labels: ['gen 2026'], values: [100, 40] },
          { type: 'bar', labels: ['gen 2026'], values: [40] },
          { type: 'line', labels: ['gen 2026'], values: [60] },
        ])
      })
    })
  })

  describe('given a slow response for a period already left', () => {
    describe('when it arrives after the one of the newer period', () => {
      it('then the newer period stays shown', async () => {
        const wrapper = mount()
        await flushPromises()
        let resolveSlow: (s: Summary) => void = () => {}
        vi.mocked(statsApi.summary)
          .mockImplementationOnce(() => new Promise((resolve) => (resolveSlow = resolve)))
          .mockResolvedValueOnce({ ...SUMMARY, income: 2 })

        wrapper.vm.shift(-1)
        wrapper.vm.shift(-1)
        await flushPromises()
        resolveSlow({ ...SUMMARY, income: 1 })
        await flushPromises()

        expect(wrapper.text()).toMatch(/2,00\s€/)
        expect(wrapper.text()).not.toMatch(/\b1,00\s€/)
      })
    })
  })

  describe('given the expenses by category over time (FE-27)', () => {
    describe('when the panel is first shown', () => {
      it('then the category trend of the period is loaded and 5 categories are shown', async () => {
        const wrapper = mount()
        await flushPromises()

        expect(statsApi.categoryTrend).toHaveBeenCalledWith(1, '2026-11-01', '2026-11-30', 'DAY')
        expect(wrapper.vm.topCategories).toBe(5)
      })
    })

    describe('when another number of categories is chosen', () => {
      it('then the choice is kept for the next visit', async () => {
        const first = mount()
        await flushPromises()

        first.vm.setTopCategories(0)
        const second = mount()
        await flushPromises()

        expect(second.vm.topCategories).toBe(0)
      })
    })
  })

  describe('given the span of each time chart', () => {
    describe('when the weekly span is chosen for the income/expense chart of the month', () => {
      it('then only that chart is reloaded, by week', async () => {
        const wrapper = mount()
        await flushPromises()
        vi.mocked(statsApi.categoryTrend).mockClear()
        vi.mocked(statsApi.balanceTrend).mockClear()
        vi.mocked(statsApi.summary).mockClear()

        wrapper.vm.setSpan('trend', 'WEEK')
        await flushPromises()

        expect(statsApi.trend).toHaveBeenLastCalledWith(1, '2026-11-01', '2026-11-30', 'WEEK')
        expect(statsApi.categoryTrend).not.toHaveBeenCalled()
        expect(statsApi.balanceTrend).not.toHaveBeenCalled()
        expect(statsApi.summary).not.toHaveBeenCalled()
        expect(wrapper.vm.spans).toEqual({ trend: 'WEEK', category: 'DAY', balance: 'DAY' })
      })
    })

    describe('when the monthly span is chosen for the categories over time of the last 90 days', () => {
      it('then the category trend and its periods are loaded by month', async () => {
        const wrapper = mount()
        await flushPromises()
        wrapper.vm.setKind('last90')
        await flushPromises()

        wrapper.vm.setSpan('category', 'MONTH')
        await flushPromises()

        expect(statsApi.categoryTrend).toHaveBeenLastCalledWith(
          1,
          '2026-08-28',
          '2026-11-25',
          'MONTH',
        )
        expect(statsApi.trend).toHaveBeenLastCalledWith(1, '2026-08-28', '2026-11-25', 'MONTH')
      })
    })

    describe('when the period changes', () => {
      it('then a span still offered is kept and the others go back to the default', async () => {
        const wrapper = mount()
        await flushPromises()
        wrapper.vm.setSpan('trend', 'WEEK')
        await flushPromises()

        wrapper.vm.setKind('year')
        await flushPromises()

        expect(wrapper.vm.spans).toEqual({ trend: 'WEEK', category: 'MONTH', balance: 'MONTH' })
        expect(statsApi.trend).toHaveBeenCalledWith(1, '2026-01-01', '2026-12-31', 'WEEK')
        expect(statsApi.balanceTrend).toHaveBeenLastCalledWith(
          1,
          '2026-01-01',
          '2026-12-31',
          'MONTH',
        )
      })
    })

    describe('when the charts are shown', () => {
      it('then each time chart offers only the spans of the period', async () => {
        const wrapper = mount()
        await flushPromises()

        const menus = wrapper.findAll('[aria-label^="Span del grafico"]')

        expect(menus.map((m) => m.attributes('aria-label'))).toEqual([
          'Span del grafico Entrate e uscite',
          'Span del grafico Uscite per categoria nel tempo',
          'Span del grafico Saldo per account',
        ])
        expect(wrapper.vm.spanItems.map((i: { label: string }) => i.label)).toEqual([
          'Giornaliero',
          'Settimanale',
        ])
      })
    })
  })
})
