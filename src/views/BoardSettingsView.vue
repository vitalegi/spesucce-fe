<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import BoardGeneralPanel from '@/components/board/BoardGeneralPanel.vue'
import MembersPanel from '@/components/board/MembersPanel.vue'
import AccountsPanel from '@/components/board/AccountsPanel.vue'
import CategoriesPanel from '@/components/board/CategoriesPanel.vue'
import TagsPanel from '@/components/board/TagsPanel.vue'
import AuditPanel from '@/components/audit/AuditPanel.vue'
import CsvPanel from '@/components/csv/CsvPanel.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'

const route = useRoute()
const store = useBoardsStore()
const registry = useRegistryStore()
const boardId = computed(() => Number(route.params.boardId))

watch(boardId, (id) => void registry.ensureLoaded(id), { immediate: true })
</script>

<template>
  <section data-testid="board-settings-view">
    <h1>Impostazioni · {{ store.currentBoard?.name }}</h1>
    <Tabs value="general" scrollable>
      <TabList>
        <Tab value="general">Generale</Tab>
        <Tab value="accounts">Account</Tab>
        <Tab value="categories">Categorie</Tab>
        <Tab value="tags">Tag</Tab>
        <Tab value="members">Membri</Tab>
        <Tab value="csv">Import/Export</Tab>
        <Tab value="audit">Storico</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="general"
          ><BoardGeneralPanel :key="boardId" :board-id="boardId"
        /></TabPanel>
        <TabPanel value="accounts"><AccountsPanel /></TabPanel>
        <TabPanel value="categories"><CategoriesPanel /></TabPanel>
        <TabPanel value="tags"><TagsPanel /></TabPanel>
        <TabPanel value="members"><MembersPanel :key="boardId" :board-id="boardId" /></TabPanel>
        <TabPanel value="csv"><CsvPanel :key="boardId" /></TabPanel>
        <TabPanel value="audit"><AuditPanel :key="boardId" /></TabPanel>
      </TabPanels>
    </Tabs>
  </section>
</template>
