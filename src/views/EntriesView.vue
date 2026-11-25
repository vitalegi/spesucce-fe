<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import EntryFormDialog from '@/components/entry/EntryFormDialog.vue'
import EntriesTable from '@/components/entry/EntriesTable.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import type { Entry } from '@/types/api'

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

function onSaved() {
  toast.add({ severity: 'success', summary: 'Movimento salvato', life: 2000 })
  void table.value?.reload()
}
</script>

<template>
  <section data-testid="entries-view">
    <div class="header">
      <h1>Movimenti · {{ boards.currentBoard?.name }}</h1>
      <Button label="Nuovo" icon="pi pi-plus" data-testid="new-entry" @click="openNew" />
    </div>
    <EntriesTable v-if="registry.boardId === boardId" ref="table" :key="boardId" @edit="openEdit" />
    <EntryFormDialog v-model:visible="dialogVisible" :entry="editing" @saved="onSaved" />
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
