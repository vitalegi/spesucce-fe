<script setup lang="ts">
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, onMounted, ref } from 'vue'
import BarChart from '@/components/stats/BarChart.vue'
import { cashflowApi } from '@/api/cashflow'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatMoney } from '@/composables/format'
import { periodTick } from '@/components/stats/chartData'
import { TOP_CATEGORY_OPTIONS, useTopCategories } from '@/components/stats/topCategories'
import { cashflowCategoryChart, cashflowChart, withRunningNet } from './cashflowData'
import type { CashflowCategoryPoint, CashflowPoint } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()

const year = ref(new Date().getFullYear())
const points = ref<CashflowPoint[]>([])
const byCategory = ref<CashflowCategoryPoint[]>([])
const error = ref<string | null>(null)
const money = (v: number) => formatMoney(v, boards.currentBoard?.currency ?? 'EUR')

async function load() {
  if (boards.currentBoardId === null) return
  error.value = null
  try {
    const boardId = boards.currentBoardId
    const from = `${year.value}-01-01`
    const to = `${year.value}-12-31`
    const [monthly, categories] = await Promise.all([
      cashflowApi.monthly(boardId, from, to),
      cashflowApi.byCategory(boardId, from, to),
    ])
    points.value = monthly
    byCategory.value = categories
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function shiftYear(step: number) {
  year.value += step
  void load()
}

onMounted(load)

const rows = computed(() => withRunningNet(points.value))
const chart = computed(() => cashflowChart(points.value))

const { topCategories, setTopCategories, topN } = useTopCategories()
const categoryChart = computed(() =>
  cashflowCategoryChart(byCategory.value, points.value, registry.categoryName, topN()),
)
/**
 * Senza animazione: il grafico nasce mentre la scheda appena scelta non e' ancora visibile e l'animazione iniziale
 * di Chart.js resterebbe ferma (barre calcolate ma non disegnate).
 */
const chartOptions = computed(() => ({
  animation: false as const,
  maintainAspectRatio: false,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: {
    legend: { position: 'bottom' as const },
    tooltip: {
      callbacks: {
        label: (ctx: { dataset: { label?: string }; parsed: { y: number | null } }) =>
          `${ctx.dataset.label}: ${money(ctx.parsed.y ?? 0)}`,
      },
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } },
    y: {
      grid: { color: '#eeeeee' },
      ticks: { callback: (v: string | number) => money(Number(v)), maxTicksLimit: 6 },
    },
  },
}))

/** Uscite per categoria: barre impilate (il totale della colonna e' l'uscita del mese). */
const categoryChartOptions = computed(() => {
  const base = chartOptions.value
  return {
    ...base,
    scales: {
      x: { ...base.scales.x, stacked: true },
      y: { ...base.scales.y, stacked: true },
    },
  }
})

defineExpose({ shiftYear, year, topCategories, setTopCategories })
</script>

<template>
  <p class="hint">
    Le entry con "spalma su N mesi" pesano qui una quota al mese (dal mese della entry); le altre e
    le ricorrenze contano per intero nel loro mese. I trasferimenti non entrano.
  </p>
  <div class="nav">
    <UButton
      icon="i-lucide-chevron-left"
      variant="ghost"
      aria-label="Anno precedente"
      @click="shiftYear(-1)"
    />
    <span class="year" data-testid="cashflow-year">{{ year }}</span>
    <UButton
      icon="i-lucide-chevron-right"
      variant="ghost"
      aria-label="Anno successivo"
      @click="shiftYear(1)"
    />
  </div>
  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
  <figure class="chart-card">
    <figcaption>Entrate e uscite per mese</figcaption>
    <div class="chart"><BarChart :data="chart" :options="chartOptions" /></div>
  </figure>
  <figure class="chart-card" data-testid="cashflow-categories">
    <figcaption class="with-menu">
      <span>Uscite per categoria</span>
      <USelect
        :model-value="topCategories"
        :items="TOP_CATEGORY_OPTIONS"
        size="sm"
        aria-label="Categorie da mostrare"
        class="w-36"
        @update:model-value="(v: number) => setTopCategories(v)"
      />
    </figcaption>
    <p v-if="categoryChart.datasets.length === 0" class="empty">Nessuna uscita nell'anno.</p>
    <!-- con molte categorie la legenda va a capo: il grafico cresce per non schiacciare le barre -->
    <div
      v-else
      class="chart"
      :style="{ height: `${260 + Math.max(0, categoryChart.datasets.length - 4) * 16}px` }"
    >
      <BarChart :data="categoryChart" :options="categoryChartOptions" />
    </div>
  </figure>
  <div class="table-scroll">
    <UTable
      :data="rows"
      :columns="[
        { id: 'c1', header: 'Mese' },
        { id: 'c2', header: 'Entrate', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        { id: 'c3', header: 'Uscite', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        { id: 'c4', header: 'Netto', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        {
          id: 'c5',
          header: 'Progressivo',
          meta: { class: { th: 'amount-col', td: 'amount-col' } },
        },
      ]"
    >
      <template #c1-cell="{ row }">{{ periodTick(row.original.month, 'MONTH') }}</template>
      <template #c2-cell="{ row }">{{ money(row.original.income) }}</template>
      <template #c3-cell="{ row }">{{ money(row.original.expense) }}</template>
      <template #c4-cell="{ row }">{{ money(row.original.net) }}</template>
      <template #c5-cell="{ row }">{{ money(row.original.runningNet) }}</template>
    </UTable>
  </div>
</template>

<style scoped>
.hint {
  color: var(--ui-text-muted);
  font-size: 0.9rem;
}

.nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  margin-bottom: 0.5rem;
}

.year {
  font-weight: 600;
  min-width: 4rem;
  text-align: center;
}

.chart-card {
  margin: 0 0 1rem;
  padding: 0.75rem;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
}

.chart-card figcaption {
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.chart-card figcaption.with-menu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.chart {
  height: 260px;
}

.empty {
  color: var(--ui-text-muted);
}

.table-scroll {
  overflow-x: auto;
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
