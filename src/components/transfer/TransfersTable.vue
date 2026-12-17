<script setup lang="ts">
import { MOBILE_TABLE_UI } from '@/components/common/table'
import { toOptions } from '@/composables/options'
import type { TableRow } from '@nuxt/ui'
import TablePager from '@/components/common/TablePager.vue'
import type { PageEvent } from '@/components/common/table'
import AppMessage from '@/components/common/AppMessage.vue'
import { onMounted, reactive, ref, watch } from 'vue'
import { useConfirm } from '@/composables/confirm'
import { transfersApi } from '@/api/transfers'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatDate, formatMoney } from '@/composables/format'
import { isRealTransfer, type SavedTransfer } from './transferForm'
import type { Transfer, TransferQuery } from '@/types/api'

const emit = defineEmits<{
  edit: [transfer: SavedTransfer]
  /** occorrenza di un trasferimento ricorrente: si apre la sua serie, con la data dell'occorrenza */
  editOccurrence: [recurrenceId: number, date: string]
}>()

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

function onPage(event: PageEvent) {
  state.first = event.first
  state.rows = event.rows
  void load()
}

watch(accountId, () => void reload())
onMounted(load)

function onRowClick(transfer: Transfer) {
  if (isRealTransfer(transfer)) emit('edit', transfer)
  else if (transfer.recurrenceId !== null)
    emit('editOccurrence', transfer.recurrenceId, transfer.date)
}

async function remove(transfer: SavedTransfer) {
  if (boards.currentBoardId === null) return
  try {
    await transfersApi.remove(boards.currentBoardId, transfer.id)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function askRemove(transfer: SavedTransfer) {
  confirm.require({
    header: 'Eliminare il trasferimento?',
    message: `${registry.accountName(transfer.fromAccountId)} → ${registry.accountName(transfer.toAccountId)} del ${formatDate(transfer.date)}`,
    acceptLabel: 'Elimina',
    danger: true,
    accept: () => void remove(transfer),
  })
}

defineExpose({ accountId, reload, remove, onRowClick })
</script>

<template>
  <div class="filters">
    <USelectMenu
      clear
      :search-input="false"
      :model-value="accountId ?? undefined"
      @update:model-value="(v: number | null | undefined) => (accountId = v ?? null)"
      :items="toOptions(registry.accounts)"
      label-key="name"
      value-key="id"
      placeholder="Account"
      aria-label="Filtra per account"
    />
  </div>

  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>

  <UTable
    :data="transfers"
    :loading="loading"
    data-testid="transfers-table"
    :on-select="(_e: Event, row: TableRow<Transfer>) => onRowClick(row.original)"
    class="clickable-rows"
    :ui="MOBILE_TABLE_UI"
    :columns="[
      {
        id: 'c1',
        header: 'Trasferimento',
        meta: { class: { th: 'mobile-col', td: 'mobile-col' } },
      },
      { id: 'c2', header: 'Data', meta: { class: { th: 'desktop-col', td: 'desktop-col' } } },
      { id: 'c3', header: 'Da', meta: { class: { th: 'desktop-col', td: 'desktop-col' } } },
      { id: 'c4', header: 'A', meta: { class: { th: 'desktop-col', td: 'desktop-col' } } },
      {
        id: 'c5',
        header: 'Descrizione',
        meta: { class: { th: 'desktop-col', td: 'desktop-col' } },
      },
      {
        id: 'c6',
        header: 'Importo',
        meta: { class: { th: 'amount-col desktop-col', td: 'amount-col desktop-col' } },
      },
      { id: 'c7', header: '', meta: { class: { th: 'actions-col', td: 'actions-col' } } },
    ]"
  >
    <template #empty>Nessun trasferimento.</template>
    <template #c1-cell="{ row }">
      <div class="compact">
        <div class="compact-main">
          <span class="compact-title"
            ><UIcon
              v-if="row.original.recurrenceId !== null"
              name="i-lucide-rotate-ccw"
              class="recurring"
              title="Occorrenza di un trasferimento ricorrente"
            />{{ registry.accountName(row.original.fromAccountId) }} →
            {{ registry.accountName(row.original.toAccountId) }}</span
          >
          <span class="compact-amount">{{
            formatMoney(row.original.amount, boards.currentBoard?.currency)
          }}</span>
        </div>
        <div class="compact-details">
          {{ formatDate(row.original.date)
          }}<template v-if="row.original.description"> · {{ row.original.description }}</template>
        </div>
      </div>
    </template>
    <template #c2-cell="{ row }">
      <UIcon
        v-if="row.original.recurrenceId !== null"
        name="i-lucide-rotate-ccw"
        class="recurring"
        title="Occorrenza di un trasferimento ricorrente"
        data-testid="recurring-badge"
      />
      {{ formatDate(row.original.date) }}
    </template>
    <template #c3-cell="{ row }">{{ registry.accountName(row.original.fromAccountId) }}</template>
    <template #c4-cell="{ row }">{{ registry.accountName(row.original.toAccountId) }}</template>
    <template #c5-cell="{ row }">{{ row.original.description ?? '—' }}</template>
    <template #c6-cell="{ row }">{{
      formatMoney(row.original.amount, boards.currentBoard?.currency)
    }}</template>
    <template #c7-cell="{ row }">
      <UButton
        v-if="isRealTransfer(row.original)"
        icon="i-lucide-trash-2"
        aria-label="Elimina trasferimento"
        variant="ghost"
        size="sm"
        color="error"
        @click.stop="isRealTransfer(row.original) && askRemove(row.original)"
      />
    </template>
  </UTable>
  <TablePager :first="state.first" :rows="state.rows" :total="total" @page="onPage" />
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

.recurring {
  display: inline-block;
  width: 0.9rem;
  height: 0.9rem;
  vertical-align: -0.1rem;
  margin-right: 0.25rem;
  color: var(--ui-primary);
}

.compact-amount {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.compact-details {
  font-size: 0.85rem;
  color: var(--ui-text-muted);
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
}
</style>
