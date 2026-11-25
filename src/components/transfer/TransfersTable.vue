<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Message from 'primevue/message'
import { transfersApi } from '@/api/transfers'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatDate, formatMoney } from '@/composables/format'
import type { Transfer, TransferQuery } from '@/types/api'

const emit = defineEmits<{ edit: [transfer: Transfer] }>()

const boards = useBoardsStore()
const registry = useRegistryStore()
const confirm = useConfirm()

const transfers = ref<Transfer[]>([])
const total = ref(0)
const loading = ref(false)
const error = ref<string | null>(null)
const state = reactive({ first: 0, rows: 50 })
const accountId = ref<number | null>(null)

function query(): TransferQuery {
  const q: TransferQuery = { page: Math.floor(state.first / state.rows), size: state.rows }
  if (accountId.value !== null) q.accountId = accountId.value
  return q
}

async function load() {
  const boardId = boards.currentBoardId
  if (boardId === null) return
  loading.value = true
  error.value = null
  try {
    const page = await transfersApi.search(boardId, query())
    transfers.value = page.items
    total.value = page.total
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function reload() {
  state.first = 0
  await load()
}

function onPage(event: DataTablePageEvent) {
  state.first = event.first
  state.rows = event.rows
  void load()
}

watch(accountId, () => void reload())
onMounted(load)

async function remove(transfer: Transfer) {
  if (boards.currentBoardId === null) return
  try {
    await transfersApi.remove(boards.currentBoardId, transfer.id)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function askRemove(transfer: Transfer) {
  confirm.require({
    header: 'Eliminare il trasferimento?',
    message: `${registry.accountName(transfer.fromAccountId)} → ${registry.accountName(transfer.toAccountId)} del ${formatDate(transfer.date)}`,
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Elimina', severity: 'danger' },
    accept: () => void remove(transfer),
  })
}

defineExpose({ accountId, reload, remove })
</script>

<template>
  <div class="filters">
    <Select
      v-model="accountId"
      :options="registry.accounts"
      option-label="name"
      option-value="id"
      placeholder="Account"
      show-clear
      aria-label="Filtra per account"
    />
  </div>

  <Message v-if="error" severity="error">{{ error }}</Message>

  <DataTable
    :value="transfers"
    lazy
    paginator
    :rows="state.rows"
    :first="state.first"
    :total-records="total"
    :rows-per-page-options="[25, 50, 100, 200]"
    :loading="loading"
    data-key="id"
    striped-rows
    size="small"
    data-testid="transfers-table"
    @page="onPage"
    @row-click="(e) => emit('edit', e.data as Transfer)"
  >
    <template #empty>Nessun trasferimento.</template>
    <Column header="Trasferimento" class="mobile-col" header-class="mobile-col">
      <template #body="{ data }">
        <div class="compact">
          <div class="compact-main">
            <span class="compact-title"
              >{{ registry.accountName(data.fromAccountId) }} →
              {{ registry.accountName(data.toAccountId) }}</span
            >
            <span class="compact-amount">{{
              formatMoney(data.amount, boards.currentBoard?.currency)
            }}</span>
          </div>
          <div class="compact-details">
            {{ formatDate(data.date)
            }}<template v-if="data.description"> · {{ data.description }}</template>
          </div>
        </div>
      </template>
    </Column>
    <Column header="Data" class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ formatDate(data.date) }}</template>
    </Column>
    <Column header="Da" class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ registry.accountName(data.fromAccountId) }}</template>
    </Column>
    <Column header="A" class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ registry.accountName(data.toAccountId) }}</template>
    </Column>
    <Column header="Descrizione" class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ data.description ?? '—' }}</template>
    </Column>
    <Column header="Importo" class="amount-col desktop-col" header-class="amount-col desktop-col">
      <template #body="{ data }">{{
        formatMoney(data.amount, boards.currentBoard?.currency)
      }}</template>
    </Column>
    <Column class="actions-col">
      <template #body="{ data }">
        <Button
          icon="pi pi-trash"
          aria-label="Elimina trasferimento"
          text
          size="small"
          severity="danger"
          @click.stop="askRemove(data)"
        />
      </template>
    </Column>
  </DataTable>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0;
}

.compact-main {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}

.compact-title {
  font-weight: 600;
}

.compact-amount {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.compact-details {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
}

:deep(.p-datatable-tbody > tr) {
  cursor: pointer;
}
</style>
