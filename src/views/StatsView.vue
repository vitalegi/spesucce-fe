<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import StatsPanel from '@/components/stats/StatsPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const boardId = computed(() => Number(route.params.boardId))

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })
</script>

<template>
  <section data-testid="stats-view">
    <h1>Statistiche · {{ boards.currentBoard?.name }}</h1>
    <StatsPanel v-if="registry.boardId === boardId" :key="boardId" />
  </section>
</template>
