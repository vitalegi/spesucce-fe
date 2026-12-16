<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBoardsStore } from '@/stores/boards'
import BoardColorDot from '@/components/board/BoardColorDot.vue'

const store = useBoardsStore()
const route = useRoute()
const router = useRouter()

const selected = computed(() => store.currentBoardId ?? undefined)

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
  <USelect
    :model-value="selected"
    :items="store.boards"
    label-key="name"
    value-key="id"
    placeholder="Seleziona board"
    aria-label="Board corrente"
    data-testid="board-switcher"
    class="min-w-32"
    @update:model-value="(id: number) => onChange(id)"
  >
    <template #leading>
      <BoardColorDot :color="store.currentBoard?.color" />
    </template>
    <template #item-leading="{ item }">
      <BoardColorDot :color="item.color" />
    </template>
  </USelect>
</template>
