<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import BoardSwitcher from '@/components/BoardSwitcher.vue'
import BottomNav from '@/components/BottomNav.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import { activeSection, boardSections } from '@/navigation'

const auth = useAuthStore()
const boards = useBoardsStore()
const route = useRoute()
const router = useRouter()

// Le board si caricano appena l'utente risulta autenticato
watch(
  () => auth.isAuthenticated,
  (authenticated) => {
    if (authenticated && !boards.loaded) void boards.load()
  },
  { immediate: true },
)

// La board nell'URL diventa quella corrente
watch(
  () => route.params.boardId,
  (boardId) => {
    if (boardId !== undefined) boards.select(Number(boardId))
  },
  { immediate: true },
)

/** Sezioni della board corrente nel menu desktop (su mobile stanno nella barra in basso). */
const sections = computed(() => {
  const boardId = boards.currentBoardId
  if (!auth.isAuthenticated || boardId === null) return []
  return boardSections(boardId, boards.currentBoard?.features)
})
const active = computed(() => activeSection(route.name))
</script>

<template>
  <UApp :toaster="{ position: 'bottom-center' }">
    <header class="top-bar">
      <RouterLink to="/" class="app-title" data-testid="app-title">Spesucce</RouterLink>
      <nav v-if="sections.length > 0" class="sections" aria-label="Sezioni della board">
        <UButton
          v-for="section in sections"
          :key="section.key"
          :to="section.to"
          :label="section.label"
          :icon="section.icon"
          :color="active === section.key ? 'primary' : 'neutral'"
          variant="ghost"
          :aria-current="active === section.key ? 'page' : undefined"
        />
        <UButton
          :to="{ name: 'boards' }"
          label="Board"
          icon="i-lucide-layout-grid"
          color="neutral"
          variant="ghost"
        />
      </nav>
      <div class="end">
        <BoardSwitcher v-if="auth.isAuthenticated && boards.boards.length > 0" />
        <UButton
          v-if="auth.isAuthenticated"
          icon="i-lucide-layout-grid"
          aria-label="Board"
          color="neutral"
          variant="ghost"
          class="mobile-only icon-btn"
          @click="router.push({ name: 'boards' })"
        />
        <UButton
          v-if="auth.isAuthenticated"
          icon="i-lucide-log-out"
          aria-label="Esci"
          color="neutral"
          variant="ghost"
          class="icon-btn"
          data-testid="logout"
          @click="auth.logout()"
        />
      </div>
    </header>

    <main
      :class="[
        'container',
        { 'with-bottom-nav': auth.isAuthenticated && boards.currentBoardId !== null },
      ]"
    >
      <RouterView />
    </main>

    <BottomNav v-if="auth.isAuthenticated" />
    <ConfirmDialog />
  </UApp>
</template>

<style scoped>
.top-bar {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: max(0.5rem, env(safe-area-inset-top)) max(0.5rem, env(safe-area-inset-right)) 0.5rem
    max(0.5rem, env(safe-area-inset-left));
  background: var(--ui-bg);
  border-bottom: 1px solid var(--ui-border);
}

.app-title {
  font-weight: 700;
  font-size: 1.15rem;
  padding: 0 0.5rem;
  color: inherit;
  text-decoration: none;
}

.sections {
  display: flex;
  flex-wrap: wrap;
  gap: 0.125rem;
}

.end {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem max(1rem, env(safe-area-inset-right)) 1rem max(1rem, env(safe-area-inset-left));
}

.mobile-only {
  display: none;
}

/* Su mobile le sezioni stanno nella barra in basso: in alto restano titolo, board e azioni */
@media (max-width: 768px) {
  .sections {
    display: none;
  }

  .mobile-only {
    display: inline-flex;
  }

  .container {
    padding-top: 0.75rem;
  }

  .container.with-bottom-nav {
    padding-bottom: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom) + 5rem);
  }
}
</style>
