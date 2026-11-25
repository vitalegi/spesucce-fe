<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import EntryFormDialog from '@/components/entry/EntryFormDialog.vue'
import EntriesTable from '@/components/entry/EntriesTable.vue'
import RecurrenceFormDialog from '@/components/recurrence/RecurrenceFormDialog.vue'
import { recurrencesApi } from '@/api/recurrences'
import { errorMessage } from '@/composables/errors'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import type { Entry, Recurrence } from '@/types/api'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const toast = useToast()

const boardId = computed(() => Number(route.params.boardId))
const dialogVisible = ref(false)
const editing = ref<Entry | null>(null)
const table = ref<InstanceType<typeof EntriesTable> | null>(null)

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })

function openNew() {
  editing.value = null
  dialogVisible.value = true
}

function openEdit(entry: Entry) {
  editing.value = entry
  dialogVisible.value = true
}

const recurrenceVisible = ref(false)
const recurrence = ref<Recurrence | null>(null)
const occurrenceDate = ref<string | null>(null)

/** Un'occorrenza non si modifica da sola: si apre la sua ricorrenza, con la scelta dell'ambito. */
async function openOccurrence(recurrenceId: number, date: string) {
  try {
    recurrence.value = await recurrencesApi.get(boardId.value, recurrenceId)
    occurrenceDate.value = date
    recurrenceVisible.value = true
  } catch (e) {
    toast.add({ severity: 'error', summary: errorMessage(e), life: 3000 })
  }
}

function openNewRecurrence() {
  recurrence.value = null
  occurrenceDate.value = null
  recurrenceVisible.value = true
}

function onRecurrenceSaved() {
  toast.add({ severity: 'success', summary: 'Ricorrenza salvata', life: 2000 })
  void table.value?.reload()
}

function onSaved() {
  toast.add({ severity: 'success', summary: 'Movimento salvato', life: 2000 })
  void table.value?.reload()
}
</script>

<template>
  <section data-testid="entries-view">
    <div class="header">
      <h1>Movimenti · {{ boards.currentBoard?.name }}</h1>
      <div class="header-actions">
        <RouterLink :to="{ name: 'recurrences', params: { boardId } }" class="link"
          >Ricorrenze</RouterLink
        >
        <Button
          label="Ricorrente"
          icon="pi pi-replay"
          severity="secondary"
          outlined
          data-testid="new-recurrence"
          @click="openNewRecurrence"
        />
        <Button
          label="Nuovo"
          icon="pi pi-plus"
          class="fab-mobile"
          data-testid="new-entry"
          @click="openNew"
        />
      </div>
    </div>
    <EntriesTable
      v-if="registry.boardId === boardId"
      ref="table"
      :key="boardId"
      @edit="openEdit"
      @edit-occurrence="openOccurrence"
    />
    <EntryFormDialog v-model:visible="dialogVisible" :entry="editing" @saved="onSaved" />
    <RecurrenceFormDialog
      v-model:visible="recurrenceVisible"
      :recurrence="recurrence"
      :occurrence-date="occurrenceDate"
      @saved="onRecurrenceSaved"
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

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.link {
  color: var(--p-primary-color);
  margin-right: 0.5rem;
}
</style>
