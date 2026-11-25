<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Select from 'primevue/select'
import { useBoardsStore } from '@/stores/boards'

const store = useBoardsStore()
const route = useRoute()
const router = useRouter()

const selected = computed(() => store.currentBoardId)

/** Cambia board restando nella stessa sezione (se la rotta e' di una board), altrimenti apre i movimenti. */
async function onChange(boardId: number) {
  store.select(boardId)
  const sameSection = route.params.boardId !== undefined && route.name
  await router.push(
    sameSection
      ? { name: route.name as string, params: { boardId: String(boardId) } }
      : { name: 'entries', params: { boardId: String(boardId) } },
  )
}

defineExpose({ onChange })
</script>

<template>
  <Select
    :model-value="selected"
    :options="store.boards"
    option-label="name"
    option-value="id"
    placeholder="Seleziona board"
    aria-label="Board corrente"
    data-testid="board-switcher"
    @update:model-value="onChange"
  />
</template>
