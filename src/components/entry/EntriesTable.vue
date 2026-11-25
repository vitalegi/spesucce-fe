<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import DataTable, { type DataTablePageEvent, type DataTableSortEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import MultiSelect from 'primevue/multiselect'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Message from 'primevue/message'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatDate, formatMoney } from '@/composables/format'
import { emptyFilters, signedAmount, toEntryQuery, type TableState } from './entryTableQuery'
import type { Entry } from '@/types/api'

const emit = defineEmits<{ edit: [entry: Entry] }>()

const boards = useBoardsStore()
const registry = useRegistryStore()
const confirm = useConfirm()

const PAGE_SIZE = 50
const SEARCH_DEBOUNCE_MS = 300

const entries = ref<Entry[]>([])
const total = ref(0)
const loading = ref(false)
const error = ref<string | null>(null)
const state = reactive<TableState>({ first: 0, rows: PAGE_SIZE, sortField: null, sortOrder: null })
const filters = reactive(emptyFilters())

async function load() {
  const boardId = boards.currentBoardId
  if (boardId === null) return
  loading.value = true
  error.value = null
  try {
    const page = await entriesApi.search(boardId, toEntryQuery(state, filters))
    entries.value = page.items
    total.value = page.total
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

/** Ricarica dalla prima pagina (filtri cambiati, nuovo movimento). */
async function reload() {
  state.first = 0
  await load()
}

function onPage(event: DataTablePageEvent) {
  state.first = event.first
  state.rows = event.rows
  void load()
}

function onSort(event: DataTableSortEvent) {
  state.sortField = typeof event.sortField === 'string' ? event.sortField : null
  state.sortOrder = event.sortOrder ?? null
  state.first = 0
  void load()
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => filters.search,
  () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => void reload(), SEARCH_DEBOUNCE_MS)
  },
)
watch(
  () => [filters.tagIds, filters.accountId, filters.categoryId],
  () => void reload(),
  { deep: true },
)
watch(
  () => boards.currentBoardId,
  () => {
    Object.assign(filters, emptyFilters())
    void reload()
  },
)
onMounted(load)
onBeforeUnmount(() => clearTimeout(searchTimer))

async function remove(entry: Entry) {
  if (boards.currentBoardId === null) return
  try {
    await entriesApi.remove(boards.currentBoardId, entry.id)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function askRemove(entry: Entry) {
  confirm.require({
    header: 'Eliminare il movimento?',
    message: `${entry.description ?? 'Movimento'} del ${formatDate(entry.date)}`,
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Elimina', severity: 'danger' },
    accept: () => void remove(entry),
  })
}

const money = (entry: Entry) => formatMoney(signedAmount(entry), boards.currentBoard?.currency)

defineExpose({ filters, reload, remove })
</script>

<template>
  <div class="filters">
    <IconField>
      <InputIcon class="pi pi-search" />
      <InputText
        v-model="filters.search"
        placeholder="Cerca nella descrizione"
        aria-label="Cerca"
        data-testid="entries-search"
      />
    </IconField>
    <MultiSelect
      v-model="filters.tagIds"
      :options="registry.tags"
      option-label="name"
      option-value="id"
      placeholder="Tag"
      display="chip"
      filter
      show-clear
      aria-label="Filtra per tag"
    />
    <Select
      v-model="filters.accountId"
      :options="registry.accounts"
      option-label="name"
      option-value="id"
      placeholder="Account"
      show-clear
      aria-label="Filtra per account"
    />
    <Select
      v-model="filters.categoryId"
      :options="registry.categories"
      option-label="name"
      option-value="id"
      placeholder="Categoria"
      filter
      show-clear
      aria-label="Filtra per categoria"
    />
  </div>

  <Message v-if="error" severity="error">{{ error }}</Message>

  <DataTable
    :value="entries"
    lazy
    paginator
    :rows="state.rows"
    :first="state.first"
    :total-records="total"
    :rows-per-page-options="[25, 50, 100, 200]"
    :loading="loading"
    data-key="id"
    removable-sort
    striped-rows
    size="small"
    data-testid="entries-table"
    @page="onPage"
    @sort="onSort"
    @row-click="(e) => emit('edit', e.data as Entry)"
  >
    <template #empty>Nessun movimento.</template>
    <Column field="date" header="Data" sortable>
      <template #body="{ data }">{{ formatDate(data.date) }}</template>
    </Column>
    <Column field="description" header="Descrizione" sortable>
      <template #body="{ data }">{{ data.description ?? '—' }}</template>
    </Column>
    <Column header="Categoria">
      <template #body="{ data }">{{ registry.categoryName(data.categoryId) }}</template>
    </Column>
    <Column header="Account">
      <template #body="{ data }">{{ registry.accountName(data.accountId) }}</template>
    </Column>
    <Column field="tag" header="Tag" sortable>
      <template #body="{ data }">
        <span class="tags">
          <Tag
            v-for="tagId in data.tagIds"
            :key="tagId"
            :value="registry.tagName(tagId)"
            severity="secondary"
          />
        </span>
      </template>
    </Column>
    <Column field="amount" header="Importo" sortable class="amount-col">
      <template #body="{ data }">
        <span :class="data.categoryType === 'EXPENSE' ? 'expense' : 'income'">{{
          money(data)
        }}</span>
      </template>
    </Column>
    <Column class="actions-col">
      <template #body="{ data }">
        <Button
          icon="pi pi-trash"
          aria-label="Elimina movimento"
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

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
}

.expense {
  color: var(--p-red-600);
}

.income {
  color: var(--p-green-600);
}

:deep(.p-datatable-tbody > tr) {
  cursor: pointer;
}
</style>
