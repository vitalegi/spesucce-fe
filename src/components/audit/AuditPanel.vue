<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Message from 'primevue/message'
import { auditApi } from '@/api/audit'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { ENTITY_LABELS, actionLabel, describeChange, entityLabel } from './auditFormat'
import type { AuditEntityType, AuditLog, AuditQuery } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()

const logs = ref<AuditLog[]>([])
const total = ref(0)
const loading = ref(false)
const error = ref<string | null>(null)
const state = reactive({ first: 0, rows: 50 })
const entityType = ref<AuditEntityType | null>(null)

const types = Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label }))
const SEVERITY = { CREATE: 'success', UPDATE: 'info', DELETE: 'danger' } as const

async function load() {
  if (boards.currentBoardId === null) return
  loading.value = true
  error.value = null
  try {
    const query: AuditQuery = { page: Math.floor(state.first / state.rows), size: state.rows }
    if (entityType.value) query.entityType = entityType.value
    const page = await auditApi.search(boards.currentBoardId, query)
    logs.value = page.items
    total.value = page.total
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

function onPage(event: DataTablePageEvent) {
  state.first = event.first
  state.rows = event.rows
  void load()
}

watch(entityType, () => {
  state.first = 0
  void load()
})
onMounted(load)

const when = (iso: string) =>
  new Date(iso).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })
const summary = (log: AuditLog) =>
  describeChange(log, registry, boards.currentBoard?.currency ?? 'EUR')

defineExpose({ entityType, load })
</script>

<template>
  <p class="hint">Chi ha creato, modificato o eliminato cosa in questa board, dal più recente.</p>
  <div class="filters">
    <Select
      v-model="entityType"
      :options="types"
      option-label="label"
      option-value="value"
      placeholder="Tutti gli elementi"
      show-clear
      aria-label="Filtra per tipo di elemento"
    />
  </div>
  <Message v-if="error" severity="error">{{ error }}</Message>
  <div class="table-scroll">
    <DataTable
      :value="logs"
      lazy
      paginator
      :rows="state.rows"
      :first="state.first"
      :total-records="total"
      :rows-per-page-options="[25, 50, 100, 200]"
      :loading="loading"
      data-key="id"
      size="small"
      striped-rows
      data-testid="audit-table"
      @page="onPage"
    >
      <template #empty>Nessuna modifica registrata.</template>
      <Column header="Quando">
        <template #body="{ data }">{{ when(data.createdAt) }}</template>
      </Column>
      <Column header="Chi">
        <template #body="{ data }">{{ data.user ?? '—' }}</template>
      </Column>
      <Column header="Azione">
        <template #body="{ data }">
          <Tag
            :value="actionLabel(data.action)"
            :severity="SEVERITY[data.action as keyof typeof SEVERITY]"
          />
        </template>
      </Column>
      <Column header="Elemento">
        <template #body="{ data }">{{ entityLabel(data.entityType) }}</template>
      </Column>
      <Column header="Dettaglio">
        <template #body="{ data }">{{ summary(data) }}</template>
      </Column>
    </DataTable>
  </div>
</template>

<style scoped>
.hint {
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.filters {
  margin: 0.5rem 0 1rem;
}

.table-scroll {
  overflow-x: auto;
}
</style>
