<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import StatsPanel from '@/components/stats/StatsPanel.vue'
import CashflowPanel from '@/components/cashflow/CashflowPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'

const route = useRoute()
const boards = useBoardsStore()
const registry = useRegistryStore()
const boardId = computed(() => Number(route.params.boardId))
// i grafici si creano solo nella scheda visibile: in una scheda nascosta il canvas nascerebbe a dimensione zero
const tab = ref<string | number>('stats')

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })
</script>

<template>
  <section data-testid="stats-view">
    <h1>Statistiche · {{ boards.currentBoard?.name }}</h1>
    <Tabs v-if="registry.boardId === boardId" v-model:value="tab">
      <TabList>
        <Tab value="stats">Andamento</Tab>
        <Tab value="cashflow">Cashflow</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="stats"><StatsPanel v-if="tab === 'stats'" :key="boardId" /></TabPanel>
        <TabPanel value="cashflow"
          ><CashflowPanel v-if="tab === 'cashflow'" :key="boardId"
        /></TabPanel>
      </TabPanels>
    </Tabs>
  </section>
</template>
