<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useBoardsStore } from '@/stores/boards'
import { activeSection, boardSections } from '@/navigation'

/** Barra di navigazione in basso, solo su schermi stretti (vedi CSS): sostituisce il menu in alto. */
const boards = useBoardsStore()
const route = useRoute()

const sections = computed(() =>
  boards.currentBoardId === null
    ? []
    : boardSections(boards.currentBoardId, boards.currentBoard?.features),
)
const active = computed(() => activeSection(route.name))
</script>

<template>
  <nav v-if="sections.length > 0" class="bottom-nav" aria-label="Sezioni della board">
    <RouterLink
      v-for="section in sections"
      v-slot="{ href, navigate }"
      :key="section.key"
      :to="section.to"
      custom
    >
      <!-- custom: la sezione e' attiva anche nelle sue sotto-pagine (es. Ricorrenze sotto Movimenti) -->
      <a
        :href="href"
        :class="['item', { active: active === section.key }]"
        :aria-current="active === section.key ? 'page' : undefined"
        @click="navigate"
      >
        <UIcon :name="section.icon" class="icon" aria-hidden="true" />
        <span>{{ section.shortLabel }}</span>
      </a>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  display: none;
}

@media (max-width: 768px) {
  .bottom-nav {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    background: var(--ui-bg);
    border-top: 1px solid var(--ui-border);
  }
}

.item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  min-height: var(--bottom-nav-height);
  font-size: 0.7rem;
  color: var(--ui-text-muted);
  text-decoration: none;
}

.item .icon {
  width: 1.3rem;
  height: 1.3rem;
}

.item.active {
  color: var(--ui-primary);
  font-weight: 600;
}
</style>
