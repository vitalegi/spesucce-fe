<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import TransferFormDialog from '@/components/transfer/TransferFormDialog.vue'
import TransfersTable from '@/components/transfer/TransfersTable.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import OfflineQueuePanel from '@/components/offline/OfflineQueuePanel.vue'
import { useOfflineQueue, type QueuedOperation } from '@/stores/offlineQueue'
import type { Transfer } from '@/types/api'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const toast = useToast()

const boardId = computed(() => Number(route.params.boardId))
const dialogVisible = ref(false)
const editing = ref<Transfer | null>(null)
const table = ref<InstanceType<typeof TransfersTable> | null>(null)
/** trasferimento in coda offline da correggere (FE-19) */
const correcting = ref<QueuedOperation<'transfer'> | null>(null)
const queue = useOfflineQueue()

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })

function openNew() {
  editing.value = null
  correcting.value = null
  dialogVisible.value = true
}

function openCorrection(item: QueuedOperation) {
  editing.value = null
  correcting.value = item as QueuedOperation<'transfer'>
  dialogVisible.value = true
}

watch(
  () => queue.lastSyncAt,
  () => void table.value?.reload(),
)

function openEdit(transfer: Transfer) {
  correcting.value = null
  editing.value = transfer
  dialogVisible.value = true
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
  toast.add({ color: 'success', title: 'Trasferimento salvato', duration: 2000 })
  void table.value?.reload()
}
</script>

<template>
  <section data-testid="transfers-view">
    <div class="header">
      <h1>Trasferimenti · {{ boards.currentBoard?.name }}</h1>
      <UButton
        label="Nuovo"
        icon="i-lucide-plus"
        class="fab-mobile"
        data-testid="new-transfer"
        @click="openNew"
      />
    </div>
    <OfflineQueuePanel kind="transfer" @correct="openCorrection" />
    <TransfersTable
      v-if="registry.boardId === boardId"
      ref="table"
      :key="boardId"
      @edit="openEdit"
    />
    <TransferFormDialog
      v-model:visible="dialogVisible"
      :transfer="editing"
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
</style>
