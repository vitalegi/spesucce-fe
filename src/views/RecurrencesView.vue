<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import type { TableRow } from '@nuxt/ui'
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import RecurrenceFormDialog from '@/components/recurrence/RecurrenceFormDialog.vue'
import { describeRecurrence } from '@/components/recurrence/recurrenceForm'
import { signedAmount } from '@/components/entry/entryTableQuery'
import { recurrencesApi } from '@/api/recurrences'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatMoney } from '@/composables/format'
import OfflineQueuePanel from '@/components/offline/OfflineQueuePanel.vue'
import { useOfflineQueue, type QueuedOperation } from '@/stores/offlineQueue'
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
/** ricorrenza in coda offline da correggere (FE-19) */
const correcting = ref<QueuedOperation<'recurrence'> | null>(null)
const queue = useOfflineQueue()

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
  correcting.value = null
  editing.value = recurrence
  dialogVisible.value = true
}

function openCorrection(item: QueuedOperation) {
  editing.value = null
  correcting.value = item as QueuedOperation<'recurrence'>
  dialogVisible.value = true
}

// dopo un invio della coda l'elenco si aggiorna con le ricorrenze arrivate al backend
watch(
  () => queue.lastSyncAt,
  () => void load(),
)

function onQueued() {
  toast.add({
    color: 'warning',
    title: 'Salvata sul dispositivo',
    description: "Senza rete: verra' inviata appena torna la connessione.",
    duration: 3000,
  })
}

function onSaved() {
  toast.add({ color: 'success', title: 'Ricorrenza salvata', duration: 2000 })
  void load()
}
</script>

<template>
  <section data-testid="recurrences-view">
    <div class="header">
      <h1>Ricorrenze · {{ boards.currentBoard?.name }}</h1>
      <!-- stessa grafica di "Nuovo" in Movimenti: in alto a destra, pulsante fisso in basso su mobile -->
      <UButton
        label="Nuova"
        icon="i-lucide-plus"
        class="fab-mobile"
        data-testid="new-recurrence"
        @click="open(null)"
      />
    </div>
    <p class="hint">
      Le occorrenze non si salvano: compaiono tra i movimenti, nei saldi, nelle statistiche e negli
      obiettivi fino a oggi (o fino alla data di fine del filtro).
    </p>
    <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
    <OfflineQueuePanel kind="recurrence" @correct="openCorrection" />
    <UTable
      :data="recurrences"
      :on-select="(_e: Event, row: TableRow<Recurrence>) => open(row.original)"
      class="clickable-rows"
      :columns="[
        { id: 'c1', header: 'Ricorrenza', meta: { class: { th: 'mobile-col', td: 'mobile-col' } } },
        {
          id: 'c2',
          header: 'Descrizione',
          meta: { class: { th: 'desktop-col', td: 'desktop-col' } },
        },
        { id: 'c3', header: 'Quando', meta: { class: { th: 'desktop-col', td: 'desktop-col' } } },
        {
          id: 'c4',
          header: 'Categoria',
          meta: { class: { th: 'desktop-col', td: 'desktop-col' } },
        },
        { id: 'c5', header: 'Account', meta: { class: { th: 'desktop-col', td: 'desktop-col' } } },
        {
          id: 'c6',
          header: 'Importo',
          meta: { class: { th: 'amount-col desktop-col', td: 'amount-col desktop-col' } },
        },
      ]"
    >
      <template #empty>Nessuna ricorrenza.</template>
      <template #c1-cell="{ row }">
        <div class="compact-main">
          <strong>{{
            row.original.description ?? registry.categoryName(row.original.categoryId)
          }}</strong>
          <span class="nowrap">{{
            formatMoney(signedAmount(row.original), boards.currentBoard?.currency)
          }}</span>
        </div>
        <div class="compact-details">
          {{ describeRecurrence(row.original) }} ·
          {{ registry.accountName(row.original.accountId) }}
        </div>
      </template>
      <template #c2-cell="{ row }">{{ row.original.description ?? '—' }}</template>
      <template #c3-cell="{ row }">{{ describeRecurrence(row.original) }}</template>
      <template #c4-cell="{ row }">{{ registry.categoryName(row.original.categoryId) }}</template>
      <template #c5-cell="{ row }">{{ registry.accountName(row.original.accountId) }}</template>
      <template #c6-cell="{ row }">{{
        formatMoney(signedAmount(row.original), boards.currentBoard?.currency)
      }}</template>
    </UTable>
    <RecurrenceFormDialog
      v-model:visible="dialogVisible"
      :recurrence="editing"
      :occurrence-date="null"
      :queued="correcting"
      @saved="onSaved"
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

.hint {
  color: var(--ui-text-muted);
  font-size: 0.9rem;
}

.compact-main {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}

.nowrap {
  white-space: nowrap;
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
