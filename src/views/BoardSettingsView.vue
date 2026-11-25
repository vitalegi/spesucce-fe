<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import BoardGeneralPanel from '@/components/board/BoardGeneralPanel.vue'
import MembersPanel from '@/components/board/MembersPanel.vue'
import { useBoardsStore } from '@/stores/boards'

const route = useRoute()
const store = useBoardsStore()
const boardId = computed(() => Number(route.params.boardId))
</script>

<template>
  <section data-testid="board-settings-view">
    <h1>Impostazioni · {{ store.currentBoard?.name }}</h1>
    <Tabs value="general" scrollable>
      <TabList>
        <Tab value="general">Generale</Tab>
        <Tab value="members">Membri</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="general"
          ><BoardGeneralPanel :key="boardId" :board-id="boardId"
        /></TabPanel>
        <TabPanel value="members"><MembersPanel :key="boardId" :board-id="boardId" /></TabPanel>
      </TabPanels>
    </Tabs>
  </section>
</template>
