<script setup lang="ts">
import TablePager from '@/components/common/TablePager.vue'
import type { PageEvent } from '@/components/common/table'
import AppTag from '@/components/common/AppTag.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { onMounted, reactive, ref, watch } from 'vue'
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

function onPage(event: PageEvent) {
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
    <USelectMenu
      clear
      :search-input="false"
      v-model="entityType"
      :items="types"
      label-key="label"
      value-key="value"
      placeholder="Tutti gli elementi"
      aria-label="Filtra per tipo di elemento"
    />
  </div>
  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
  <div class="table-scroll">
    <UTable
      :data="logs"
      :loading="loading"
      data-testid="audit-table"
      :columns="[
        { id: 'c1', header: 'Quando' },
        { id: 'c2', header: 'Chi' },
        { id: 'c3', header: 'Azione' },
        { id: 'c4', header: 'Elemento' },
        { id: 'c5', header: 'Dettaglio' },
      ]"
    >
      <template #empty>Nessuna modifica registrata.</template>
      <template #c1-cell="{ row }">{{ when(row.original.createdAt) }}</template>
      <template #c2-cell="{ row }">{{ row.original.user ?? '—' }}</template>
      <template #c3-cell="{ row }">
        <AppTag
          :value="actionLabel(row.original.action)"
          :severity="SEVERITY[row.original.action as keyof typeof SEVERITY]"
        />
      </template>
      <template #c4-cell="{ row }">{{ entityLabel(row.original.entityType) }}</template>
      <template #c5-cell="{ row }">{{ summary(row.original) }}</template>
    </UTable>
    <TablePager :first="state.first" :rows="state.rows" :total="total" @page="onPage" />
  </div>
</template>

<style scoped>
.hint {
  color: var(--ui-text-muted);
  font-size: 0.9rem;
}

.filters {
  margin: 0.5rem 0 1rem;
}

.table-scroll {
  overflow-x: auto;
}
</style>
