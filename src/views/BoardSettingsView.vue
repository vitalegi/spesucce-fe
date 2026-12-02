<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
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

const tabs = [
  { label: 'Generale', value: 'general', slot: 'general' as const },
  { label: 'Account', value: 'accounts', slot: 'accounts' as const },
  { label: 'Categorie', value: 'categories', slot: 'categories' as const },
  { label: 'Tag', value: 'tags', slot: 'tags' as const },
  { label: 'Membri', value: 'members', slot: 'members' as const },
  { label: 'Import/Export', value: 'csv', slot: 'csv' as const },
  { label: 'Storico', value: 'audit', slot: 'audit' as const },
]
</script>

<template>
  <section data-testid="board-settings-view">
    <h1>Impostazioni · {{ store.currentBoard?.name }}</h1>
    <!-- su mobile le schede scorrono in orizzontale -->
    <UTabs
      :items="tabs"
      default-value="general"
      variant="link"
      :ui="{ list: 'overflow-x-auto', trigger: 'shrink-0' }"
    >
      <template #general><BoardGeneralPanel :key="boardId" :board-id="boardId" /></template>
      <template #accounts><AccountsPanel /></template>
      <template #categories><CategoriesPanel /></template>
      <template #tags><TagsPanel /></template>
      <template #members><MembersPanel :key="boardId" :board-id="boardId" /></template>
      <template #csv><CsvPanel :key="boardId" /></template>
      <template #audit><AuditPanel :key="boardId" /></template>
    </UTabs>
  </section>
</template>
