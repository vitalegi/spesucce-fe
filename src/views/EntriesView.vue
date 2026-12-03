<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import EntryFormDialog from '@/components/entry/EntryFormDialog.vue'
import EntriesTable from '@/components/entry/EntriesTable.vue'
import RecurrenceFormDialog from '@/components/recurrence/RecurrenceFormDialog.vue'
import { recurrencesApi } from '@/api/recurrences'
import { errorMessage } from '@/composables/errors'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import OfflineQueuePanel from '@/components/offline/OfflineQueuePanel.vue'
import { useOfflineQueue, type QueuedOperation } from '@/stores/offlineQueue'
import type { Entry, Recurrence } from '@/types/api'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const toast = useToast()

const boardId = computed(() => Number(route.params.boardId))
const dialogVisible = ref(false)
const editing = ref<Entry | null>(null)
const table = ref<InstanceType<typeof EntriesTable> | null>(null)
/** movimento in coda offline da correggere (FE-19) */
const correcting = ref<QueuedOperation<'entry'> | null>(null)
const queue = useOfflineQueue()

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })

function openNew() {
  editing.value = null
  correcting.value = null
  dialogVisible.value = true
}

function openCorrection(item: QueuedOperation) {
  editing.value = null
  correcting.value = item as QueuedOperation<'entry'>
  dialogVisible.value = true
}

// dopo un invio della coda l'elenco si aggiorna con i movimenti arrivati al backend
watch(
  () => queue.lastSyncAt,
  () => void table.value?.reload(),
)

function openEdit(entry: Entry) {
  correcting.value = null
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
    toast.add({ color: 'error', title: errorMessage(e), duration: 3000 })
  }
}

function onRecurrenceSaved() {
  toast.add({ color: 'success', title: 'Ricorrenza salvata', duration: 2000 })
  void table.value?.reload()
}

function onQueued() {
  toast.add({
    color: 'warning',
    title: 'Salvato sul dispositivo',
    description: "Senza rete: verra' inviato appena torna la connessione.",
    duration: 3000,
  })
}

function onSaved() {
  toast.add({ color: 'success', title: 'Movimento salvato', duration: 2000 })
  void table.value?.reload()
}
</script>

<template>
  <section data-testid="entries-view">
    <div class="header">
      <h1>Movimenti · {{ boards.currentBoard?.name }}</h1>
      <div class="header-actions">
        <UButton
          label="Nuovo"
          icon="i-lucide-plus"
          class="fab-mobile"
          data-testid="new-entry"
          @click="openNew"
        />
      </div>
    </div>
    <OfflineQueuePanel kind="entry" @correct="openCorrection" />
    <EntriesTable
      v-if="registry.boardId === boardId"
      ref="table"
      :key="boardId"
      @edit="openEdit"
      @edit-occurrence="openOccurrence"
    />
    <EntryFormDialog
      v-model:visible="dialogVisible"
      :entry="editing"
      :queued="correcting"
      @saved="onSaved"
      @queued="onQueued"
    />
    <RecurrenceFormDialog
      v-model:visible="recurrenceVisible"
      :recurrence="recurrence"
      :occurrence-date="occurrenceDate"
      @saved="onRecurrenceSaved"
      @queued="onQueued"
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
</style>
