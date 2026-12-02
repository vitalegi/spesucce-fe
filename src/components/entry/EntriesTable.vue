<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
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
import { bulkTagChange } from './bulkChange'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatDate, formatMoney } from '@/composables/format'
import {
  emptyFilters,
  isRealEntry,
  rowKey,
  signedAmount,
  toEntryQuery,
  type TableState,
} from './entryTableQuery'
import type { BulkChange, Entry } from '@/types/api'

const emit = defineEmits<{
  edit: [entry: Entry]
  /** click su un'occorrenza: si apre la sua ricorrenza a partire dalla data dell'occorrenza */
  editOccurrence: [recurrenceId: number, date: string]
}>()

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
const selected = ref<Entry[]>([])
const bulkAccountId = ref<number | null>(null)
const bulkCategoryId = ref<number | null>(null)
const bulkAddTagIds = ref<number[]>([])
const bulkRemoveTagIds = ref<number[]>([])
const bulkDescription = ref('')
const bulkBusy = ref(false)

async function load() {
  const boardId = boards.currentBoardId
  if (boardId === null) return
  loading.value = true
  error.value = null
  try {
    const page = await entriesApi.search(boardId, toEntryQuery(state, filters))
    entries.value = page.items
    total.value = page.total
    const visible = new Set(page.items.filter(isRealEntry).map((e) => e.id))
    selected.value = selected.value.filter((e) => e.id !== null && visible.has(e.id))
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
  if (boards.currentBoardId === null || entry.id === null) return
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

const selectedIds = () => selected.value.filter(isRealEntry).map((e) => e.id)

/** Esegue un'operazione in blocco: tutto o niente lato server; la selezione resta se fallisce. */
async function runBulk(action: (boardId: number, ids: number[]) => Promise<unknown>) {
  const boardId = boards.currentBoardId
  const ids = selectedIds()
  if (boardId === null || ids.length === 0) return
  bulkBusy.value = true
  error.value = null
  try {
    await action(boardId, ids)
    selected.value = []
    bulkAccountId.value = null
    bulkCategoryId.value = null
    bulkAddTagIds.value = []
    bulkRemoveTagIds.value = []
    bulkDescription.value = ''
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    bulkBusy.value = false
  }
}

const bulkDelete = () => runBulk((boardId, ids) => entriesApi.bulkDelete(boardId, ids))
const bulkUpdate = (change: BulkChange) =>
  runBulk((boardId, ids) => entriesApi.bulkUpdate(boardId, ids, change))

const bulkTags = computed(() => bulkTagChange(bulkAddTagIds.value, bulkRemoveTagIds.value))

async function applyBulkTags() {
  if (bulkTags.value) await bulkUpdate(bulkTags.value)
}

/** La descrizione sostituisce quella di tutti i selezionati: si chiede conferma (vuota = cancellate). */
function askBulkDescription() {
  const description = bulkDescription.value.trim()
  confirm.require({
    header: `Sostituire la descrizione di ${selected.value.length} movimenti?`,
    message: description
      ? `Tutti avranno la descrizione "${description}".`
      : 'Le descrizioni dei movimenti selezionati verranno cancellate.',
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Sostituisci' },
    accept: () => void bulkUpdate({ description }),
  })
}

function askBulkDelete() {
  confirm.require({
    header: 'Eliminare i movimenti selezionati?',
    message: `${selected.value.length} movimenti`,
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Elimina', severity: 'danger' },
    accept: () => void bulkDelete(),
  })
}

function onRowClick(entry: Entry) {
  if (isRealEntry(entry)) emit('edit', entry)
  else if (entry.recurrenceId !== null) emit('editOccurrence', entry.recurrenceId, entry.date)
}

/** Riga compatta (mobile): data · categoria · account */
const details = (entry: Entry) =>
  [
    formatDate(entry.date),
    registry.categoryName(entry.categoryId),
    registry.accountName(entry.accountId),
  ].join(' · ')

const money = (entry: Entry) => formatMoney(signedAmount(entry), boards.currentBoard?.currency)

const bulkCategories = computed(() => registry.categories.filter((c) => !c.archived))

defineExpose({
  filters,
  reload,
  remove,
  selected,
  bulkDelete,
  bulkUpdate,
  bulkAddTagIds,
  bulkRemoveTagIds,
  bulkDescription,
  applyBulkTags,
  askBulkDescription,
  onRowClick,
})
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

  <div v-if="selected.length > 0" class="bulk" data-testid="bulk-toolbar">
    <span class="bulk-count">{{ selected.length }} selezionati</span>
    <Select
      v-model="bulkAccountId"
      :options="registry.usableAccounts()"
      option-label="name"
      option-value="id"
      placeholder="Sposta su account"
      aria-label="Nuovo account"
      size="small"
    />
    <Button
      label="Applica"
      size="small"
      outlined
      :disabled="bulkAccountId === null || bulkBusy"
      @click="bulkUpdate({ accountId: bulkAccountId! })"
    />
    <Select
      v-model="bulkCategoryId"
      :options="bulkCategories"
      option-label="name"
      option-value="id"
      placeholder="Cambia categoria"
      aria-label="Nuova categoria"
      filter
      size="small"
    />
    <Button
      label="Applica"
      size="small"
      outlined
      :disabled="bulkCategoryId === null || bulkBusy"
      @click="bulkUpdate({ categoryId: bulkCategoryId! })"
    />
    <MultiSelect
      v-model="bulkAddTagIds"
      :options="registry.tags"
      option-label="name"
      option-value="id"
      placeholder="Aggiungi tag"
      aria-label="Tag da aggiungere"
      display="chip"
      filter
      size="small"
    />
    <MultiSelect
      v-model="bulkRemoveTagIds"
      :options="registry.tags"
      option-label="name"
      option-value="id"
      placeholder="Togli tag"
      aria-label="Tag da togliere"
      display="chip"
      filter
      size="small"
    />
    <Button
      label="Applica"
      size="small"
      outlined
      :disabled="bulkTags === null || bulkBusy"
      data-testid="bulk-tags"
      @click="applyBulkTags"
    />
    <InputText
      v-model="bulkDescription"
      placeholder="Nuova descrizione"
      aria-label="Nuova descrizione"
      maxlength="500"
      size="small"
    />
    <Button
      label="Imposta"
      size="small"
      outlined
      :disabled="bulkBusy"
      data-testid="bulk-description"
      @click="askBulkDescription"
    />
    <Button
      label="Elimina"
      icon="pi pi-trash"
      size="small"
      severity="danger"
      :disabled="bulkBusy"
      data-testid="bulk-delete"
      @click="askBulkDelete"
    />
    <Button label="Annulla selezione" size="small" text @click="selected = []" />
  </div>

  <DataTable
    :value="entries"
    lazy
    paginator
    :rows="state.rows"
    :first="state.first"
    :total-records="total"
    :rows-per-page-options="[25, 50, 100, 200]"
    v-model:selection="selected"
    :loading="loading"
    :data-key="rowKey"
    :is-data-selectable="({ data }: { data: Entry }) => isRealEntry(data)"
    removable-sort
    striped-rows
    size="small"
    data-testid="entries-table"
    @page="onPage"
    @sort="onSort"
    @row-click="(e) => onRowClick(e.data as Entry)"
  >
    <template #empty>Nessun movimento.</template>
    <Column selection-mode="multiple" header-style="width: 3rem" />
    <Column header="Movimento" class="mobile-col" header-class="mobile-col">
      <template #body="{ data }">
        <div class="compact" data-testid="entry-compact">
          <div class="compact-main">
            <span class="compact-title">
              <i
                v-if="data.recurrenceId !== null"
                class="pi pi-replay recurring"
                title="Occorrenza di una ricorrenza"
              />
              {{ data.description ?? registry.categoryName(data.categoryId) }}
            </span>
            <span
              :class="['compact-amount', data.categoryType === 'EXPENSE' ? 'expense' : 'income']"
              >{{ money(data) }}</span
            >
          </div>
          <div class="compact-details">{{ details(data) }}</div>
        </div>
      </template>
    </Column>
    <Column field="date" header="Data" sortable class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ formatDate(data.date) }}</template>
    </Column>
    <Column
      field="description"
      header="Descrizione"
      sortable
      class="desktop-col"
      header-class="desktop-col"
    >
      <template #body="{ data }">
        <i
          v-if="data.recurrenceId !== null"
          class="pi pi-replay recurring"
          title="Occorrenza di una ricorrenza"
          data-testid="recurring-badge"
        />
        {{ data.description ?? '—' }}
      </template>
    </Column>
    <Column header="Categoria" class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ registry.categoryName(data.categoryId) }}</template>
    </Column>
    <Column header="Account" class="desktop-col" header-class="desktop-col">
      <template #body="{ data }">{{ registry.accountName(data.accountId) }}</template>
    </Column>
    <Column field="tag" header="Tag" sortable class="desktop-col" header-class="desktop-col">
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
    <Column
      field="amount"
      header="Importo"
      sortable
      class="amount-col desktop-col"
      header-class="amount-col desktop-col"
    >
      <template #body="{ data }">
        <span :class="data.categoryType === 'EXPENSE' ? 'expense' : 'income'">{{
          money(data)
        }}</span>
      </template>
    </Column>
    <Column class="actions-col">
      <template #body="{ data }">
        <Button
          v-if="isRealEntry(data)"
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

.bulk {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem;
  border-radius: 6px;
  background: var(--p-highlight-background);
}

.bulk-count {
  font-weight: 600;
}

.recurring {
  font-size: 0.8rem;
  margin-right: 0.25rem;
  color: var(--p-primary-color);
}

.compact {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.compact-main {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}

.compact-title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
}

.compact-amount {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.compact-details {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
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
