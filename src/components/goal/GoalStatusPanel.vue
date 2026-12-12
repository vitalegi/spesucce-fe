<script setup lang="ts">
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, onMounted, ref } from 'vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import { goalsApi } from '@/api/goals'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatMoney } from '@/composables/format'
import { periodRange, type Period } from '@/composables/period'
import { balanceMessage } from './goalStatus'
import type { GoalStatus } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()

const period = ref<Period>({ kind: 'month', anchor: new Date() })
const status = ref<GoalStatus | null>(null)
const error = ref<string | null>(null)
const currency = computed(() => boards.currentBoard?.currency ?? 'EUR')
const money = (v: number) => formatMoney(v, currency.value)

async function load() {
  if (boards.currentBoardId === null) return
  error.value = null
  try {
    const range = periodRange(period.value)
    status.value = await goalsApi.status(boards.currentBoardId, range?.from, range?.to)
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function setPeriod(value: Period) {
  period.value = value
  void load()
}

onMounted(load)

/** Saldo cumulato: il proprio account (preferito) per primo, poi gli altri nell'ordine delle anagrafiche. */
const balances = computed(() => {
  const rows = (status.value?.cumulative ?? []).map((s) => ({
    ...s,
    name: registry.accountName(s.accountId),
    own: s.accountId === registry.favouriteAccountId,
  }))
  return [...rows.filter((r) => r.own), ...rows.filter((r) => !r.own)]
})

const periodRows = computed(() =>
  (status.value?.accounts ?? []).map((s) => ({ ...s, name: registry.accountName(s.accountId) })),
)

defineExpose({ load, setPeriod })
</script>

<template>
  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>

  <h2>Situazione totale</h2>
  <p class="hint">
    Speso (uscite coperte da un obiettivo − entrate coperte + trasferimenti fatti − ricevuti)
    rispetto alla quota attesa, su tutta la storia: non dipende dal periodo scelto sotto. Contano
    anche movimenti e trasferimenti con data futura, le ricorrenze solo fino a oggi. Le entrate
    (rimborsi, regali) riducono la spesa da dividere.
  </p>
  <div class="balances">
    <div
      v-for="row in balances"
      :key="row.accountId"
      :class="['balance', { favourite: row.own }]"
      data-testid="goal-balance"
    >
      <span class="name">
        <i v-if="row.own" class="i-lucide-star" aria-label="Account preferito" />
        {{ row.name }}
      </span>
      <span
        :class="[
          'message',
          row.difference > 0.005 ? 'credit' : row.difference < -0.005 ? 'debt' : '',
        ]"
        >{{ balanceMessage(row.difference, row.own, currency) }}</span
      >
    </div>
  </div>

  <h2>Periodo</h2>
  <PeriodPicker :model-value="period" @update:model-value="setPeriod" />
  <AppMessage v-if="status && status.uncoveredExpense > 0" severity="warn">
    Uscite senza obiettivo nel periodo: {{ money(status.uncoveredExpense) }} (non contano nella
    ripartizione).
  </AppMessage>
  <div class="table-scroll">
    <UTable
      :data="periodRows"
      :columns="[
        { id: 'name', accessorKey: 'name', header: 'Account' },
        { id: 'c2', header: 'Speso', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        { id: 'c3', header: 'Atteso', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
        { id: 'c4', header: 'Differenza', meta: { class: { th: 'amount-col', td: 'amount-col' } } },
      ]"
    >
      <template #c2-cell="{ row }">{{ money(row.original.spent) }}</template>
      <template #c3-cell="{ row }">{{ money(row.original.expected) }}</template>
      <template #c4-cell="{ row }">{{ money(row.original.difference) }}</template>
    </UTable>
  </div>
</template>

<style scoped>
.hint {
  color: var(--ui-text-muted);
  font-size: 0.9rem;
}

.balances {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 0.75rem;
}

.balance {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
}

.balance.favourite {
  border-color: var(--ui-primary);
  border-width: 2px;
}

.name {
  font-weight: 600;
}

.name .pi {
  color: var(--ui-primary);
  font-size: 0.85rem;
}

.message {
  font-size: 1.1rem;
}

.message.credit {
  color: var(--ui-success);
}

.message.debt {
  color: var(--ui-error);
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
