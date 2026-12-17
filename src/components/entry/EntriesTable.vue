<script setup lang="ts">
import { MOBILE_TABLE_UI } from '@/components/common/table'
import { toOptions } from '@/composables/options'
import type { TableRow } from '@nuxt/ui'
import TablePager from '@/components/common/TablePager.vue'
import type { PageEvent } from '@/components/common/table'
import AppTag from '@/components/common/AppTag.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useConfirm } from '@/composables/confirm'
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

function onPage(event: PageEvent) {
  state.first = event.first
  state.rows = event.rows
  void load()
}

function onSort(event: { sortField: string | null; sortOrder: number | null }) {
  state.sortField = event.sortField
  state.sortOrder = event.sortOrder
  state.first = 0
  void load()
}

/** Click sull'intestazione: crescente, poi decrescente, poi nessun ordinamento (data decrescente). */
function toggleSort(field: string) {
  if (state.sortField !== field) onSort({ sortField: field, sortOrder: 1 })
  else if (state.sortOrder === 1) onSort({ sortField: field, sortOrder: -1 })
  else onSort({ sortField: null, sortOrder: null })
}

/** Ordinamento mostrato dal controllo mobile: senza scelta, quello di default (data, piu' recenti prima). */
const mobileSort = computed(() => ({
  field: state.sortField ?? 'date',
  dir: state.sortField !== null && state.sortOrder === 1 ? ('asc' as const) : ('desc' as const),
}))
const SORT_OPTIONS = [
  { label: 'Data', value: 'date' },
  { label: 'Importo', value: 'amount' },
  { label: 'Descrizione', value: 'description' },
  { label: 'Tag', value: 'tag' },
]

/** Mobile: cambia il campo mantenendo la direzione corrente. */
function setSortField(field: string) {
  onSort({ sortField: field, sortOrder: mobileSort.value.dir === 'asc' ? 1 : -1 })
}

/** Mobile: inverte la direzione sul campo corrente. */
function toggleSortDir() {
  onSort({ sortField: mobileSort.value.field, sortOrder: mobileSort.value.dir === 'asc' ? -1 : 1 })
}

function sortIcon(field: string) {
  if (state.sortField !== field) return 'i-lucide-arrow-up-down'
  return state.sortOrder === 1 ? 'i-lucide-arrow-up' : 'i-lucide-arrow-down'
}

// Selezione: solo i movimenti reali (le occorrenze delle ricorrenze non si modificano in blocco)
const selectable = computed(() => entries.value.filter(isRealEntry))
const isSelected = (entry: Entry) => selected.value.some((e) => e.id === entry.id)
const allSelected = computed(
  () => selectable.value.length > 0 && selectable.value.every((e) => isSelected(e)),
)

function toggleSelected(entry: Entry, value: boolean) {
  selected.value = value
    ? [...selected.value.filter((e) => e.id !== entry.id), entry]
    : selected.value.filter((e) => e.id !== entry.id)
}

function toggleAll(value: boolean) {
  selected.value = value ? [...selectable.value] : []
}

const sortable = (id: string, header: string, cls: string) => ({
  id,
  header,
  meta: { class: { th: cls, td: cls } },
})
const columns = [
  { id: 'select', header: '', meta: { class: { th: 'w-12', td: 'w-12' } } },
  { id: 'compact', header: 'Movimento', meta: { class: { th: 'mobile-col', td: 'mobile-col' } } },
  sortable('date', 'Data', 'desktop-col'),
  sortable('description', 'Descrizione', 'desktop-col'),
  {
    id: 'category',
    header: 'Categoria',
    meta: { class: { th: 'desktop-col', td: 'desktop-col' } },
  },
  { id: 'account', header: 'Account', meta: { class: { th: 'desktop-col', td: 'desktop-col' } } },
  sortable('tag', 'Tag', 'desktop-col'),
  sortable('amount', 'Importo', 'amount-col desktop-col'),
  { id: 'actions', header: '', meta: { class: { th: 'actions-col', td: 'actions-col' } } },
]
const SORT_LABELS: Record<string, string> = {
  date: 'Data',
  description: 'Descrizione',
  tag: 'Tag',
  amount: 'Importo',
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
    acceptLabel: 'Elimina',
    danger: true,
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
    acceptLabel: 'Sostituisci',
    accept: () => void bulkUpdate({ description }),
  })
}

function askBulkDelete() {
  confirm.require({
    header: 'Eliminare i movimenti selezionati?',
    message: `${selected.value.length} movimenti`,
    acceptLabel: 'Elimina',
    danger: true,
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
  toggleSort,
  setSortField,
  toggleSortDir,
  mobileSort,
  toggleAll,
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
  <!-- FE-23: ricerca su tutta la prima riga, tag / account / categoria insieme sulla seconda -->
  <div class="filters">
    <div class="filters-search" data-testid="filters-search">
      <UInput
        v-model="filters.search"
        icon="i-lucide-search"
        placeholder="Cerca nella descrizione"
        aria-label="Cerca"
        class="w-full"
        data-testid="entries-search"
      />
    </div>
    <div class="filters-row" data-testid="filters-row">
      <USelectMenu
        :search-input="false"
        multiple
        clear
        v-model="filters.tagIds"
        :items="registry.tags"
        label-key="name"
        value-key="id"
        placeholder="Tag"
        aria-label="Filtra per tag"
      />
      <USelectMenu
        clear
        :search-input="false"
        :model-value="filters.accountId ?? undefined"
        @update:model-value="(v: number | null | undefined) => (filters.accountId = v ?? null)"
        :items="toOptions(registry.accounts)"
        label-key="name"
        value-key="id"
        placeholder="Account"
        aria-label="Filtra per account"
      />
      <USelectMenu
        :search-input="false"
        clear
        :model-value="filters.categoryId ?? undefined"
        @update:model-value="(v: number | null | undefined) => (filters.categoryId = v ?? null)"
        :items="toOptions(registry.categories)"
        label-key="name"
        value-key="id"
        placeholder="Categoria"
        aria-label="Filtra per categoria"
      />
    </div>
  </div>

  <!-- mobile: le intestazioni delle colonne sono nascoste, l'ordinamento passa da qui (stesso stato della tabella) -->
  <div class="mobile-sort mobile-col" data-testid="mobile-sort">
    <span class="sort-label">Ordina per</span>
    <USelect
      :model-value="mobileSort.field"
      :items="SORT_OPTIONS"
      aria-label="Ordina per"
      class="flex-1"
      @update:model-value="(v: string) => setSortField(v)"
    />
    <UButton
      :icon="
        mobileSort.dir === 'asc'
          ? 'i-lucide-arrow-up-narrow-wide'
          : 'i-lucide-arrow-down-wide-narrow'
      "
      color="neutral"
      variant="outline"
      :aria-label="`Ordine ${mobileSort.dir === 'asc' ? 'crescente' : 'decrescente'}: inverti`"
      class="icon-btn"
      data-testid="mobile-sort-dir"
      @click="toggleSortDir"
    />
  </div>

  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>

  <div v-if="selected.length > 0" class="bulk" data-testid="bulk-toolbar">
    <span class="bulk-count">{{ selected.length }} selezionati</span>
    <USelect
      :model-value="bulkAccountId ?? undefined"
      @update:model-value="(v: number | null | undefined) => (bulkAccountId = v ?? null)"
      :items="toOptions(registry.usableAccounts())"
      label-key="name"
      value-key="id"
      placeholder="Sposta su account"
      aria-label="Nuovo account"
      size="sm"
    />
    <UButton
      label="Applica"
      size="sm"
      variant="outline"
      :disabled="bulkAccountId === null || bulkBusy"
      @click="bulkUpdate({ accountId: bulkAccountId! })"
    />
    <USelectMenu
      :search-input="false"
      :model-value="bulkCategoryId ?? undefined"
      @update:model-value="(v: number | null | undefined) => (bulkCategoryId = v ?? null)"
      :items="toOptions(bulkCategories)"
      label-key="name"
      value-key="id"
      placeholder="Cambia categoria"
      aria-label="Nuova categoria"
      size="sm"
    />
    <UButton
      label="Applica"
      size="sm"
      variant="outline"
      :disabled="bulkCategoryId === null || bulkBusy"
      @click="bulkUpdate({ categoryId: bulkCategoryId! })"
    />
    <USelectMenu
      :search-input="false"
      multiple
      v-model="bulkAddTagIds"
      :items="registry.tags"
      label-key="name"
      value-key="id"
      placeholder="Aggiungi tag"
      aria-label="Tag da aggiungere"
      size="sm"
    />
    <USelectMenu
      :search-input="false"
      multiple
      v-model="bulkRemoveTagIds"
      :items="registry.tags"
      label-key="name"
      value-key="id"
      placeholder="Togli tag"
      aria-label="Tag da togliere"
      size="sm"
    />
    <UButton
      label="Applica"
      size="sm"
      variant="outline"
      :disabled="bulkTags === null || bulkBusy"
      data-testid="bulk-tags"
      @click="applyBulkTags"
    />
    <UInput
      v-model="bulkDescription"
      placeholder="Nuova descrizione"
      aria-label="Nuova descrizione"
      maxlength="500"
      size="sm"
    />
    <UButton
      label="Imposta"
      size="sm"
      variant="outline"
      :disabled="bulkBusy"
      data-testid="bulk-description"
      @click="askBulkDescription"
    />
    <UButton
      label="Elimina"
      icon="i-lucide-trash-2"
      size="sm"
      color="error"
      :disabled="bulkBusy"
      data-testid="bulk-delete"
      @click="askBulkDelete"
    />
    <UButton label="Annulla selezione" size="sm" variant="ghost" @click="selected = []" />
  </div>

  <UTable
    :data="entries"
    :columns="columns"
    :loading="loading"
    :get-row-id="(entry: Entry) => rowKey(entry)"
    :on-select="(_e: Event, row: TableRow<Entry>) => onRowClick(row.original)"
    class="clickable-rows"
    :ui="MOBILE_TABLE_UI"
    data-testid="entries-table"
  >
    <template #empty>Nessun movimento.</template>
    <template #select-header>
      <UCheckbox
        :model-value="allSelected"
        :disabled="selectable.length === 0"
        aria-label="Seleziona tutti i movimenti della pagina"
        @update:model-value="(v: boolean | 'indeterminate') => toggleAll(v === true)"
      />
    </template>
    <template #select-cell="{ row }">
      <!-- @click.stop: la selezione non apre il movimento -->
      <span @click.stop>
        <UCheckbox
          v-if="isRealEntry(row.original)"
          :model-value="isSelected(row.original)"
          :aria-label="`Seleziona ${row.original.description ?? 'movimento'}`"
          data-testid="entry-select"
          @update:model-value="
            (v: boolean | 'indeterminate') => toggleSelected(row.original, v === true)
          "
        />
      </span>
    </template>
    <template v-for="field in Object.keys(SORT_LABELS)" :key="field" #[`${field}-header`]>
      <UButton
        :label="SORT_LABELS[field]"
        :trailing-icon="sortIcon(field)"
        color="neutral"
        variant="ghost"
        size="sm"
        class="-mx-2.5 text-sm font-semibold"
        :aria-label="`Ordina per ${SORT_LABELS[field]?.toLowerCase()}`"
        @click="toggleSort(field)"
      />
    </template>
    <template #compact-cell="{ row }">
      <div class="compact" data-testid="entry-compact">
        <div class="compact-main">
          <span class="compact-title">
            <UIcon
              v-if="row.original.recurrenceId !== null"
              name="i-lucide-rotate-ccw"
              class="recurring"
              title="Occorrenza di una ricorrenza"
            />
            {{ row.original.description ?? registry.categoryName(row.original.categoryId) }}
          </span>
          <span
            :class="[
              'compact-amount',
              row.original.categoryType === 'EXPENSE' ? 'expense' : 'income',
            ]"
            >{{ money(row.original) }}</span
          >
        </div>
        <div class="compact-details">{{ details(row.original) }}</div>
      </div>
    </template>
    <template #date-cell="{ row }">{{ formatDate(row.original.date) }}</template>
    <template #description-cell="{ row }">
      <UIcon
        v-if="row.original.recurrenceId !== null"
        name="i-lucide-rotate-ccw"
        class="recurring"
        title="Occorrenza di una ricorrenza"
        data-testid="recurring-badge"
      />
      {{ row.original.description ?? '—' }}
    </template>
    <template #category-cell="{ row }">{{
      registry.categoryName(row.original.categoryId)
    }}</template>
    <template #account-cell="{ row }">{{ registry.accountName(row.original.accountId) }}</template>
    <template #tag-cell="{ row }">
      <span class="tags">
        <AppTag
          v-for="tagId in row.original.tagIds"
          :key="tagId"
          :value="registry.tagName(tagId)"
          severity="secondary"
        />
      </span>
    </template>
    <template #amount-cell="{ row }">
      <span :class="row.original.categoryType === 'EXPENSE' ? 'expense' : 'income'">{{
        money(row.original)
      }}</span>
    </template>
    <template #actions-cell="{ row }">
      <UButton
        v-if="isRealEntry(row.original)"
        icon="i-lucide-trash-2"
        aria-label="Elimina movimento"
        variant="ghost"
        size="sm"
        color="error"
        class="icon-btn"
        @click.stop="askRemove(row.original)"
      />
    </template>
  </UTable>
  <TablePager :first="state.first" :rows="state.rows" :total="total" @page="onPage" />
</template>

<style scoped>
.mobile-sort {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.sort-label {
  color: var(--ui-text-muted);
  font-size: 0.875rem;
  white-space: nowrap;
}

.filters {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin: 1rem 0;
}

/* tre colonne uguali anche su mobile; min-width: 0 lascia stringere i campi invece di andare a capo */
.filters-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.filters-row > * {
  min-width: 0;
}

.bulk {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem;
  border-radius: 6px;
  background: var(--ui-bg-elevated);
}

.bulk-count {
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
  color: var(--ui-text-muted);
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
  color: var(--ui-error);
}

.income {
  color: var(--ui-success);
}
</style>
