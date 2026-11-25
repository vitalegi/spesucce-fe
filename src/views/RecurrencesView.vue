<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Message from 'primevue/message'
import RecurrenceFormDialog from '@/components/recurrence/RecurrenceFormDialog.vue'
import { describeRecurrence } from '@/components/recurrence/recurrenceForm'
import { signedAmount } from '@/components/entry/entryTableQuery'
import { recurrencesApi } from '@/api/recurrences'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatMoney } from '@/composables/format'
import type { Recurrence } from '@/types/api'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const toast = useToast()

const boardId = computed(() => Number(route.params.boardId))
const recurrences = ref<Recurrence[]>([])
const error = ref<string | null>(null)
const dialogVisible = ref(false)
const editing = ref<Recurrence | null>(null)

async function load() {
  error.value = null
  try {
    recurrences.value = await recurrencesApi.list(boardId.value)
  } catch (e) {
    error.value = errorMessage(e)
  }
}

watch(
  boardId,
  async (id) => {
    await registry.ensureLoaded(id)
    await load()
  },
  { immediate: true },
)

function open(recurrence: Recurrence | null) {
  editing.value = recurrence
  dialogVisible.value = true
}

function onSaved() {
  toast.add({ severity: 'success', summary: 'Ricorrenza salvata', life: 2000 })
  void load()
}
</script>

<template>
  <section data-testid="recurrences-view">
    <div class="header">
      <h1>Ricorrenze · {{ boards.currentBoard?.name }}</h1>
      <Button label="Nuova" icon="pi pi-plus" @click="open(null)" />
    </div>
    <p class="hint">
      Le occorrenze non si salvano: compaiono tra i movimenti, nei saldi, nelle statistiche e negli
      obiettivi fino a oggi (o fino alla data di fine del filtro).
    </p>
    <Message v-if="error" severity="error">{{ error }}</Message>
    <DataTable
      :value="recurrences"
      data-key="id"
      size="small"
      striped-rows
      @row-click="(e) => open(e.data as Recurrence)"
    >
      <template #empty>Nessuna ricorrenza.</template>
      <Column header="Descrizione">
        <template #body="{ data }">{{ data.description ?? '—' }}</template>
      </Column>
      <Column header="Quando">
        <template #body="{ data }">{{ describeRecurrence(data) }}</template>
      </Column>
      <Column header="Categoria">
        <template #body="{ data }">{{ registry.categoryName(data.categoryId) }}</template>
      </Column>
      <Column header="Account">
        <template #body="{ data }">{{ registry.accountName(data.accountId) }}</template>
      </Column>
      <Column header="Importo" class="amount-col">
        <template #body="{ data }">{{
          formatMoney(signedAmount(data), boards.currentBoard?.currency)
        }}</template>
      </Column>
    </DataTable>
    <RecurrenceFormDialog
      v-model:visible="dialogVisible"
      :recurrence="editing"
      :occurrence-date="null"
      @saved="onSaved"
    />
  </section>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.hint {
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

:deep(.amount-col) {
  text-align: right;
  white-space: nowrap;
}

:deep(.p-datatable-tbody > tr) {
  cursor: pointer;
}
</style>
