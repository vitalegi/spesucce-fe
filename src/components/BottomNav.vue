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
        <i :class="section.icon" aria-hidden="true" />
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
    z-index: 900;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    background: var(--p-content-background);
    border-top: 1px solid var(--p-content-border-color);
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
  color: var(--p-text-muted-color);
  text-decoration: none;
}

.item .pi {
  font-size: 1.2rem;
}

.item.active {
  color: var(--p-primary-color);
  font-weight: 600;
}
</style>
