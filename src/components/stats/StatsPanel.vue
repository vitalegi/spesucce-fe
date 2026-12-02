<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import Chart from 'primevue/chart'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Message from 'primevue/message'
import { statsApi } from '@/api/stats'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatMoney, toIsoDate } from '@/composables/format'
import PeriodPicker from '@/components/PeriodPicker.vue'
import {
  granularityOf,
  periodRange,
  shiftPeriod,
  type Period,
  type PeriodKind,
} from '@/composables/period'
import {
  accountsWithMovements,
  balanceLines,
  expenseByCategory,
  incomeExpenseTrend,
} from './chartData'
import type { AccountBalance, Granularity, Summary, TrendPoint } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()

const period = ref<Period>({ kind: 'month', anchor: new Date() })

/**
 * Dati di un periodo, assegnati tutti insieme con la granularita' con cui sono stati chiesti: i grafici cambiano una
 * sola volta, quando arrivano i dati nuovi, e mai con la granularita' nuova applicata ai dati vecchi (FE-20).
 */
interface Loaded {
  summary: Summary | null
  balances: AccountBalance[]
  trend: TrendPoint[]
  balanceTrend: AccountBalance[]
  granularity: Granularity
}
const loaded = shallowRef<Loaded>({
  summary: null,
  balances: [],
  trend: [],
  balanceTrend: [],
  granularity: granularityOf(period.value),
})
const summary = computed(() => loaded.value.summary)
const balances = computed(() => loaded.value.balances)
const loading = ref(false)
const error = ref<string | null>(null)

const currency = computed(() => boards.currentBoard?.currency ?? 'EUR')
const money = (value: number | undefined) => formatMoney(value ?? 0, currency.value)
let lastRequest = 0

async function load() {
  const boardId = boards.currentBoardId
  if (boardId === null) return
  const request = ++lastRequest
  loading.value = true
  error.value = null
  try {
    const today = toIsoDate(new Date())
    const range = periodRange(period.value)
    const chartRange = range ?? { from: (await statsApi.firstDate(boardId)) ?? today, to: today }
    const g = granularityOf(period.value)
    const [s, b, t, bt] = await Promise.all([
      statsApi.summary(boardId, range?.from, range?.to),
      statsApi.balances(boardId, chartRange.to),
      statsApi.trend(boardId, chartRange.from, chartRange.to, g),
      statsApi.balanceTrend(boardId, chartRange.from, chartRange.to, g),
    ])
    // una risposta arrivata dopo quella di un periodo scelto piu' tardi non deve sovrascriverla
    if (request !== lastRequest) return
    loaded.value = { summary: s, balances: b, trend: t, balanceTrend: bt, granularity: g }
  } catch (e) {
    if (request === lastRequest) error.value = errorMessage(e)
  } finally {
    if (request === lastRequest) loading.value = false
  }
}

function setPeriod(value: Period) {
  period.value = value
  void load()
}

const shift = (step: number) => setPeriod(shiftPeriod(period.value, step))
const setKind = (kind: PeriodKind) => setPeriod({ kind, anchor: new Date() })

onMounted(load)

const categoryChart = computed(() =>
  expenseByCategory(summary.value?.byCategory ?? [], registry.categoryName),
)
const trendChart = computed(() => incomeExpenseTrend(loaded.value.trend, loaded.value.granularity))
const balanceChart = computed(() =>
  balanceLines(
    loaded.value.balanceTrend,
    // nei grafici solo gli account movimentati nel periodo; la tabella sotto li mostra tutti
    accountsWithMovements(registry.accounts, summary.value?.byAccount ?? []),
    loaded.value.granularity,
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
          label: (ctx: { dataset: { label?: string }; parsed: { x: number; y: number } }) =>
            `${ctx.dataset.label}: ${money(valueAxis === 'x' ? ctx.parsed.x : ctx.parsed.y)}`,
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

const categoryOptions = computed(() => buildOptions('x', false))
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

defineExpose({ shift, setKind, period })
</script>

<template>
  <PeriodPicker :model-value="period" @update:model-value="setPeriod" />

  <Message v-if="error" severity="error">{{ error }}</Message>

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
      <p v-if="categoryChart.labels.length === 0" class="empty">Nessuna uscita nel periodo.</p>
      <Chart
        v-else
        type="bar"
        :data="categoryChart"
        :options="categoryOptions"
        :style="{ height: `${Math.max(160, categoryChart.labels.length * 32)}px` }"
      />
    </figure>
    <figure class="chart-card">
      <figcaption>Entrate e uscite</figcaption>
      <Chart type="bar" :data="trendChart" :options="trendOptions" class="chart" />
    </figure>
    <figure class="chart-card wide">
      <figcaption>Saldo per account</figcaption>
      <Chart type="line" :data="balanceChart" :options="balanceOptions" class="chart" />
    </figure>
  </div>

  <h2>Account</h2>
  <div class="table-scroll">
    <DataTable
      :value="accountRows"
      data-key="id"
      size="small"
      striped-rows
      data-testid="stats-accounts"
    >
      <Column field="name" header="Account" />
      <Column header="Saldo" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.balance) }}</template>
      </Column>
      <Column header="Entrate" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.income) }}</template>
      </Column>
      <Column header="Uscite" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.expense) }}</template>
      </Column>
      <Column header="Trasf. ricevuti" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.transfersIn) }}</template>
      </Column>
      <Column header="Trasf. inviati" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.transfersOut) }}</template>
      </Column>
      <Column header="Uscite nette" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.netExpense) }}</template>
      </Column>
    </DataTable>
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
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
}

.tile-label {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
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
  border: 1px solid var(--p-content-border-color);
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

.table-scroll {
  overflow-x: auto;
}

.empty {
  color: var(--p-text-muted-color);
}

:deep(.amount-col .p-datatable-column-header-content) {
  justify-content: flex-end;
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
