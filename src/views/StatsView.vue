<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import StatsPanel from '@/components/stats/StatsPanel.vue'
import CashflowPanel from '@/components/cashflow/CashflowPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const boardId = computed(() => Number(route.params.boardId))
// i grafici si creano solo nella scheda visibile (UTabs smonta le schede nascoste): in una scheda nascosta il
// canvas nascerebbe a dimensione zero
const tab = ref('stats')
const tabs = [
  { label: 'Andamento', value: 'stats', slot: 'stats' as const },
  { label: 'Cashflow', value: 'cashflow', slot: 'cashflow' as const },
]

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })
</script>

<template>
  <section data-testid="stats-view">
    <h1>Statistiche · {{ boards.currentBoard?.name }}</h1>
    <UTabs
      v-if="registry.boardId === boardId"
      v-model="tab"
      :items="tabs"
      variant="link"
      :unmount-on-hide="true"
    >
      <template #stats><StatsPanel :key="boardId" /></template>
      <template #cashflow><CashflowPanel :key="boardId" /></template>
    </UTabs>
  </section>
</template>
