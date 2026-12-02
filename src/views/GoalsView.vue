<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import GoalStatusPanel from '@/components/goal/GoalStatusPanel.vue'
import GoalsPanel from '@/components/goal/GoalsPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import Message from 'primevue/message'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const boardId = computed(() => Number(route.params.boardId))

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })
</script>

<template>
  <section data-testid="goals-view">
    <h1>Obiettivi · {{ boards.currentBoard?.name }}</h1>
    <Message v-if="boards.currentBoard?.features?.goals === false" severity="info">
      Gli obiettivi non sono abilitati su questa board: l'owner può attivarli nelle impostazioni.
    </Message>
    <template v-else-if="registry.boardId === boardId">
      <GoalStatusPanel :key="`status-${boardId}`" />
      <GoalsPanel :key="`goals-${boardId}`" />
    </template>
  </section>
</template>
