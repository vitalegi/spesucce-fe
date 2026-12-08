<script setup lang="ts">
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, onMounted, ref, shallowRef } from 'vue'
import BarChart from './BarChart.vue'
import LineChart from './LineChart.vue'
import PieChart from './PieChart.vue'
import { statsApi } from '@/api/stats'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatMoney, toIsoDate } from '@/composables/format'
import PeriodPicker from '@/components/PeriodPicker.vue'
import {
  GRANULARITY_LABELS,
  granularityOf,
  granularityOptions,
  periodRange,
  shiftPeriod,
  type Period,
  type PeriodKind,
} from '@/composables/period'
import {
  accountsWithMovements,
  balanceLines,
  categoryTrend,
  expenseShare,
  incomeExpenseTrend,
} from './chartData'
import type {
  AccountBalance,
  CategoryTrendPoint,
  Granularity,
  Summary,
  TrendPoint,
} from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()

const period = ref<Period>({ kind: 'month', anchor: new Date() })

/** Grafici temporali, ognuno con il proprio span (giornaliero, settimanale, ...). */
type ChartKey = 'trend' | 'category' | 'balance'
type Spans = Record<ChartKey, Granularity>

const spans = ref<Spans>(defaultSpans(period.value))
function defaultSpans(p: Period): Spans {
  const g = granularityOf(p)
  return { trend: g, category: g, balance: g }
}

/**
 * Dati di ogni grafico, assegnati con lo span con cui sono stati chiesti: un grafico cambia una sola volta, quando
 * arrivano i dati nuovi, e mai con lo span nuovo applicato ai dati vecchi (FE-20). Al cambio di periodo tutto si
 * assegna nello stesso momento.
 */
interface TrendData {
  points: TrendPoint[]
  granularity: Granularity
}
interface CategoryData {
  points: CategoryTrendPoint[]
  /** tutti i periodi del grafico: il trend per categoria contiene solo quelli con movimenti */
  periods: string[]
  granularity: Granularity
}
interface BalanceData {
  points: AccountBalance[]
  granularity: Granularity
}
const totals = shallowRef<{ summary: Summary | null; balances: AccountBalance[] }>({
  summary: null,
  balances: [],
})
const trendData = shallowRef<TrendData>({ points: [], granularity: spans.value.trend })
const categoryData = shallowRef<CategoryData>({
  points: [],
  periods: [],
  granularity: spans.value.category,
})
const balanceData = shallowRef<BalanceData>({ points: [], granularity: spans.value.balance })
const summary = computed(() => totals.value.summary)
const balances = computed(() => totals.value.balances)
const loading = ref(false)
const error = ref<string | null>(null)

const currency = computed(() => boards.currentBoard?.currency ?? 'EUR')
const money = (value: number | undefined) => formatMoney(value ?? 0, currency.value)

type Range = { from: string; to: string }
const fetchTrend = async (boardId: number, r: Range, g: Granularity): Promise<TrendData> => ({
  points: await statsApi.trend(boardId, r.from, r.to, g),
  granularity: g,
})
async function fetchCategory(
  boardId: number,
  r: Range,
  g: Granularity,
  sameSpanTrend?: Promise<TrendData>,
): Promise<CategoryData> {
  const [points, trend] = await Promise.all([
    statsApi.categoryTrend(boardId, r.from, r.to, g),
    sameSpanTrend ?? fetchTrend(boardId, r, g),
  ])
  return { points, periods: trend.points.map((p) => p.periodStart), granularity: g }
}
const fetchBalance = async (boardId: number, r: Range, g: Granularity): Promise<BalanceData> => ({
  points: await statsApi.balanceTrend(boardId, r.from, r.to, g),
  granularity: g,
})

/**
 * Ultima richiesta del periodo e di ogni grafico: una risposta arrivata dopo quella di una scelta piu' recente
 * (periodo o span) non deve sovrascriverla.
 */
let periodRequest = 0
const chartRequest: Record<ChartKey, number> = { trend: 0, category: 0, balance: 0 }
/** Intervallo dei grafici del periodo corrente ("tutto" parte dal primo movimento), riusato al cambio di span. */
let chartRange: Promise<Range> | null = null

async function load() {
  const boardId = boards.currentBoardId
  if (boardId === null) return
  const request = ++periodRequest
  const charts = {
    trend: ++chartRequest.trend,
    category: ++chartRequest.category,
    balance: ++chartRequest.balance,
  }
  loading.value = true
  error.value = null
  try {
    const today = toIsoDate(new Date())
    const range = periodRange(period.value)
    chartRange = range
      ? Promise.resolve(range)
      : statsApi.firstDate(boardId).then((first) => ({ from: first ?? today, to: today }))
    const r = await chartRange
    const s = spans.value
    const trend = fetchTrend(boardId, r, s.trend)
    const [sm, b, t, c, bt] = await Promise.all([
      statsApi.summary(boardId, range?.from, range?.to),
      statsApi.balances(boardId, r.to),
      trend,
      fetchCategory(boardId, r, s.category, s.category === s.trend ? trend : undefined),
      fetchBalance(boardId, r, s.balance),
    ])
    if (request !== periodRequest) return
    totals.value = { summary: sm, balances: b }
    if (charts.trend === chartRequest.trend) trendData.value = t
    if (charts.category === chartRequest.category) categoryData.value = c
    if (charts.balance === chartRequest.balance) balanceData.value = bt
  } catch (e) {
    if (request === periodRequest) error.value = errorMessage(e)
  } finally {
    if (request === periodRequest) loading.value = false
  }
}

/** Cambia lo span di un solo grafico e ricarica solo i suoi dati. */
async function setSpan(key: ChartKey, g: Granularity) {
  spans.value = { ...spans.value, [key]: g }
  const boardId = boards.currentBoardId
  if (boardId === null || chartRange === null) return
  const request = ++chartRequest[key]
  try {
    const r = await chartRange
    if (key === 'trend') {
      const data = await fetchTrend(boardId, r, g)
      if (request === chartRequest.trend) trendData.value = data
    } else if (key === 'category') {
      const data = await fetchCategory(boardId, r, g)
      if (request === chartRequest.category) categoryData.value = data
    } else {
      const data = await fetchBalance(boardId, r, g)
      if (request === chartRequest.balance) balanceData.value = data
    }
  } catch (e) {
    if (request === chartRequest[key]) error.value = errorMessage(e)
  }
}

/** Voci del menu dello span: solo quelle sensate per il periodo scelto. */
const spanItems = computed(() =>
  granularityOptions(period.value.kind).map((g) => ({ label: GRANULARITY_LABELS[g], value: g })),
)

/** Al cambio di periodo ogni grafico tiene il suo span se e' ancora offerto, altrimenti torna a quello di default. */
function setPeriod(value: Period) {
  const offered = granularityOptions(value.kind)
  const fallback = granularityOf(value)
  const keep = (g: Granularity) => (offered.includes(g) ? g : fallback)
  spans.value = {
    trend: keep(spans.value.trend),
    category: keep(spans.value.category),
    balance: keep(spans.value.balance),
  }
  period.value = value
  void load()
}

const shift = (step: number) => setPeriod(shiftPeriod(period.value, step))
const setKind = (kind: PeriodKind) => setPeriod({ kind, anchor: new Date() })

onMounted(load)

/** Torta delle uscite per categoria (FE-26): le 9 categorie maggiori, le altre in "Altro". */
const pieChart = computed(() =>
  expenseShare(summary.value?.byCategory ?? [], registry.categoryName),
)

/** Quante categorie mostrare nell'andamento per categoria (FE-27); 0 = tutte. Preferenza del solo browser. */
const TOP_CATEGORIES_KEY = 'spesucce.stats.topCategories'
const TOP_CATEGORY_OPTIONS = [
  { label: '3 categorie', value: 3 },
  { label: '5 categorie', value: 5 },
  { label: '10 categorie', value: 10 },
  { label: 'Tutte', value: 0 },
]
const DEFAULT_TOP_CATEGORIES = 5
function readTopCategories(): number {
  try {
    const saved = localStorage.getItem(TOP_CATEGORIES_KEY)
    const value = Number(saved)
    return saved !== null && TOP_CATEGORY_OPTIONS.some((o) => o.value === value)
      ? value
      : DEFAULT_TOP_CATEGORIES
  } catch {
    return DEFAULT_TOP_CATEGORIES
  }
}
const topCategories = ref(readTopCategories())
function setTopCategories(value: number) {
  topCategories.value = value
  try {
    localStorage.setItem(TOP_CATEGORIES_KEY, String(value))
  } catch {
    // storage non disponibile (navigazione privata): la scelta vale solo per questa pagina
  }
}

const categoryTrendChart = computed(() =>
  categoryTrend(
    categoryData.value.points,
    categoryData.value.periods,
    categoryData.value.granularity,
    registry.categoryName,
    topCategories.value === 0 ? null : topCategories.value,
  ),
)
const trendChart = computed(() =>
  incomeExpenseTrend(trendData.value.points, trendData.value.granularity),
)
const balanceChart = computed(() =>
  balanceLines(
    balanceData.value.points,
    // nei grafici solo gli account movimentati nel periodo; la tabella sotto li mostra tutti
    accountsWithMovements(registry.accounts, summary.value?.byAccount ?? []),
    balanceData.value.granularity,
  ),
)

/**
 * Opzioni comuni: griglia discreta, valori in valuta nei tooltip e sugli assi del valore. Calcolate una volta (per
 * valuta): un oggetto nuovo a ogni render farebbe ricreare il grafico da PrimeVue (FE-20).
 */
function buildOptions(valueAxis: 'x' | 'y', legend: boolean) {
  const valueTicks = {
    callback: (v: string | number) => money(Number(v)),
    maxRotation: 0,
    maxTicksLimit: 6,
  }
  const categoryTicks = { maxRotation: 0, autoSkip: true, maxTicksLimit: 12 }
  return {
    maintainAspectRatio: false,
    indexAxis: valueAxis === 'x' ? ('y' as const) : ('x' as const),
    interaction: { mode: 'index' as const, intersect: false },
    plugins: {
      legend: { display: legend, position: 'bottom' as const },
      tooltip: {
        callbacks: {
          label: (ctx: {
            dataset: { label?: string }
            parsed: { x: number | null; y: number | null }
          }) =>
            `${ctx.dataset.label}: ${money((valueAxis === 'x' ? ctx.parsed.x : ctx.parsed.y) ?? 0)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: valueAxis === 'x', color: '#eeeeee' },
        ticks: valueAxis === 'x' ? valueTicks : categoryTicks,
      },
      y: {
        grid: { display: valueAxis === 'y', color: '#eeeeee' },
        ticks: valueAxis === 'y' ? valueTicks : categoryTicks,
      },
    },
  }
}

/** Ciambella: legenda in basso, tooltip con importo e percentuale sul totale delle uscite. */
const pieOptions = computed(() => ({
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' as const },
    tooltip: {
      callbacks: {
        label: (ctx: { label: string; dataIndex: number; parsed: number }) =>
          `${ctx.label}: ${money(ctx.parsed)} (${pieChart.value.percentages[ctx.dataIndex]?.toLocaleString('it-IT')}%)`,
      },
    },
  },
}))
/** Andamento per categoria: barre impilate (il totale della colonna e' l'uscita del periodo). */
const categoryTrendOptions = computed(() => {
  const base = buildOptions('y', true)
  return {
    ...base,
    scales: {
      x: { ...base.scales.x, stacked: true },
      y: { ...base.scales.y, stacked: true },
    },
  }
})
const trendOptions = computed(() => buildOptions('y', true))
// legenda solo con piu' linee: il booleano cambia di rado, cosi' le opzioni non cambiano a ogni nuovo dato
const balanceLegend = computed(() => balanceChart.value.datasets.length > 1)
const balanceOptions = computed(() => buildOptions('y', balanceLegend.value))

const accountRows = computed(() =>
  registry.accounts.map((account) => {
    const totals = summary.value?.byAccount.find((t) => t.accountId === account.id)
    return {
      id: account.id,
      name: account.name,
      balance: balances.value.find((b) => b.accountId === account.id)?.balance ?? 0,
      income: totals?.income ?? 0,
      expense: totals?.expense ?? 0,
      transfersIn: totals?.transfersIn ?? 0,
      transfersOut: totals?.transfersOut ?? 0,
      netExpense: totals?.netExpense ?? 0,
    }
  }),
)

defineExpose({
  shift,
  setKind,
  period,
  topCategories,
  setTopCategories,
  spans,
  setSpan,
  spanItems,
})
</script>

<template>
  <PeriodPicker :model-value="period" @update:model-value="setPeriod" />

  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>

  <div class="tiles" :aria-busy="loading">
    <div class="tile">
      <span class="tile-label">Entrate</span>
      <span class="tile-value">{{ money(summary?.income) }}</span>
    </div>
    <div class="tile">
      <span class="tile-label">Uscite</span>
      <span class="tile-value">{{ money(summary?.expense) }}</span>
    </div>
    <div class="tile">
      <span class="tile-label">Netto</span>
      <span class="tile-value">{{ money(summary?.net) }}</span>
    </div>
  </div>

  <div class="charts">
    <figure class="chart-card">
      <figcaption>Uscite per categoria</figcaption>
      <p v-if="pieChart.labels.length === 0" class="empty">Nessuna uscita nel periodo.</p>
      <div v-else class="chart pie">
        <PieChart :data="pieChart" :options="pieOptions" />
      </div>
    </figure>
    <figure class="chart-card">
      <figcaption class="with-menu">
        <span>Entrate e uscite</span>
        <USelect
          :model-value="spans.trend"
          :items="spanItems"
          size="sm"
          aria-label="Span del grafico Entrate e uscite"
          class="w-36"
          @update:model-value="(v: Granularity) => setSpan('trend', v)"
        />
      </figcaption>
      <div class="chart"><BarChart :data="trendChart" :options="trendOptions" /></div>
    </figure>
    <figure class="chart-card wide" data-testid="category-trend">
      <figcaption class="with-menu">
        <span>Uscite per categoria nel tempo</span>
        <span class="menus">
          <USelect
            :model-value="spans.category"
            :items="spanItems"
            size="sm"
            aria-label="Span del grafico Uscite per categoria nel tempo"
            class="w-36"
            @update:model-value="(v: Granularity) => setSpan('category', v)"
          />
          <USelect
            :model-value="topCategories"
            :items="TOP_CATEGORY_OPTIONS"
            size="sm"
            aria-label="Categorie da mostrare"
            class="w-36"
            @update:model-value="(v: number) => setTopCategories(v)"
          />
        </span>
      </figcaption>
      <p v-if="categoryTrendChart.datasets.length === 0" class="empty">
        Nessuna uscita nel periodo.
      </p>
      <!-- con molte categorie la legenda va a capo: il grafico cresce per non schiacciare le barre -->
      <div
        v-else
        class="chart"
        :style="{ height: `${260 + Math.max(0, categoryTrendChart.datasets.length - 4) * 16}px` }"
      >
        <BarChart :data="categoryTrendChart" :options="categoryTrendOptions" />
      </div>
    </figure>
    <figure class="chart-card wide">
      <figcaption class="with-menu">
        <span>Saldo per account</span>
        <USelect
          :model-value="spans.balance"
          :items="spanItems"
          size="sm"
          aria-label="Span del grafico Saldo per account"
          class="w-36"
          @update:model-value="(v: Granularity) => setSpan('balance', v)"
        />
      </figcaption>
      <div class="chart"><LineChart :data="balanceChart" :options="balanceOptions" /></div>
    </figure>
  </div>

  <h2>Account</h2>
  <div class="table-scroll">
    <UTable
      :data="accountRows"
      data-testid="stats-accounts"
      :columns="[
        { id: 'name', accessorKey: 'name', header: 'Account' },
        { id: 'c2', header: 'Saldo', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        { id: 'c3', header: 'Entrate', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        { id: 'c4', header: 'Uscite', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        {
          id: 'c5',
          header: 'Trasf. ricevuti',
          meta: { class: { th: 'amount-col', td: 'amount-col' } },
        },
        {
          id: 'c6',
          header: 'Trasf. inviati',
          meta: { class: { th: 'amount-col', td: 'amount-col' } },
        },
        {
          id: 'c7',
          header: 'Uscite nette',
          meta: { class: { th: 'amount-col', td: 'amount-col' } },
        },
      ]"
    >
      <template #c2-cell="{ row }">{{ money(row.original.balance) }}</template>
      <template #c3-cell="{ row }">{{ money(row.original.income) }}</template>
      <template #c4-cell="{ row }">{{ money(row.original.expense) }}</template>
      <template #c5-cell="{ row }">{{ money(row.original.transfersIn) }}</template>
      <template #c6-cell="{ row }">{{ money(row.original.transfersOut) }}</template>
      <template #c7-cell="{ row }">{{ money(row.original.netExpense) }}</template>
    </UTable>
  </div>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.tile {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
}

.tile-label {
  font-size: 0.85rem;
  color: var(--ui-text-muted);
}

.tile-value {
  font-size: 1.4rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 768px) {
  .tiles {
    grid-template-columns: repeat(3, 1fr);
    gap: 0.4rem;
  }

  .tile {
    padding: 0.5rem 0.6rem;
  }

  .tile-value {
    font-size: 0.95rem;
  }
}

.charts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
  gap: 1rem;
}

.chart-card {
  margin: 0;
  padding: 0.75rem;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
}

.chart-card.wide {
  grid-column: 1 / -1;
}

.chart-card figcaption {
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.chart {
  height: 260px;
}

.chart.pie {
  height: 300px;
}

.chart-card figcaption.with-menu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.chart-card figcaption .menus {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.table-scroll {
  overflow-x: auto;
}

.empty {
  color: var(--ui-text-muted);
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
