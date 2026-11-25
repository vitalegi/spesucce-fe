<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import TransferFormDialog from '@/components/transfer/TransferFormDialog.vue'
import TransfersTable from '@/components/transfer/TransfersTable.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import type { Transfer } from '@/types/api'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const toast = useToast()

const boardId = computed(() => Number(route.params.boardId))
const dialogVisible = ref(false)
const editing = ref<Transfer | null>(null)
const table = ref<InstanceType<typeof TransfersTable> | null>(null)

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })

function openNew() {
  editing.value = null
  dialogVisible.value = true
}

function openEdit(transfer: Transfer) {
  editing.value = transfer
  dialogVisible.value = true
}

function onSaved() {
  toast.add({ severity: 'success', summary: 'Trasferimento salvato', life: 2000 })
  void table.value?.reload()
}
</script>

<template>
  <section data-testid="transfers-view">
    <div class="header">
      <h1>Trasferimenti · {{ boards.currentBoard?.name }}</h1>
      <Button
        label="Nuovo"
        icon="pi pi-plus"
        class="fab-mobile"
        data-testid="new-transfer"
        @click="openNew"
      />
    </div>
    <TransfersTable
      v-if="registry.boardId === boardId"
      ref="table"
      :key="boardId"
      @edit="openEdit"
    />
    <TransferFormDialog v-model:visible="dialogVisible" :transfer="editing" @saved="onSaved" />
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
