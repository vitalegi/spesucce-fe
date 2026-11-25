<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import EntryFormDialog from '@/components/entry/EntryFormDialog.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const toast = useToast()

const boardId = computed(() => Number(route.params.boardId))
const dialogVisible = ref(false)

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })

function onSaved() {
  toast.add({ severity: 'success', summary: 'Movimento salvato', life: 2000 })
}
</script>

<template>
  <section data-testid="entries-view">
    <div class="header">
      <h1>Movimenti · {{ boards.currentBoard?.name }}</h1>
      <Button
        label="Nuovo"
        icon="pi pi-plus"
        data-testid="new-entry"
        @click="dialogVisible = true"
      />
    </div>
    <EntryFormDialog v-model:visible="dialogVisible" :entry="null" @saved="onSaved" />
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
