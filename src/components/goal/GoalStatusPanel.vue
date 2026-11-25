<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Message from 'primevue/message'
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
  <Message v-if="error" severity="error">{{ error }}</Message>

  <h2>Situazione dall'inizio</h2>
  <p class="hint">
    Speso (uscite coperte da un obiettivo + trasferimenti fatti − ricevuti) rispetto alla quota
    attesa, fino alla fine del periodo scelto.
  </p>
  <div class="balances">
    <div
      v-for="row in balances"
      :key="row.accountId"
      :class="['balance', { favourite: row.own }]"
      data-testid="goal-balance"
    >
      <span class="name">
        <i v-if="row.own" class="pi pi-star-fill" aria-label="Account preferito" />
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
  <Message v-if="status && status.uncoveredExpense > 0" severity="warn" size="small">
    Uscite senza obiettivo nel periodo: {{ money(status.uncoveredExpense) }} (non contano nella
    ripartizione).
  </Message>
  <div class="table-scroll">
    <DataTable :value="periodRows" data-key="accountId" size="small" striped-rows>
      <Column field="name" header="Account" />
      <Column header="Speso" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.spent) }}</template>
      </Column>
      <Column header="Atteso" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.expected) }}</template>
      </Column>
      <Column header="Differenza" class="amount-col" header-class="amount-col">
        <template #body="{ data }">{{ money(data.difference) }}</template>
      </Column>
    </DataTable>
  </div>
</template>

<style scoped>
.hint {
  color: var(--p-text-muted-color);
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
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
}

.balance.favourite {
  border-color: var(--p-primary-color);
  border-width: 2px;
}

.name {
  font-weight: 600;
}

.name .pi {
  color: var(--p-primary-color);
  font-size: 0.85rem;
}

.message {
  font-size: 1.1rem;
}

.message.credit {
  color: var(--p-green-700);
}

.message.debt {
  color: var(--p-red-600);
}

.table-scroll {
  overflow-x: auto;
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
