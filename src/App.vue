<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Menubar from 'primevue/menubar'
import Button from 'primevue/button'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import BoardSwitcher from '@/components/BoardSwitcher.vue'
import BottomNav from '@/components/BottomNav.vue'
import { boardSections } from '@/navigation'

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

const items = computed(() => {
  const boardId = boards.currentBoardId
  if (!auth.isAuthenticated || boardId === null) return []
  return [
    ...boardSections(boardId, boards.currentBoard?.features).map((section) => ({
      label: section.label,
      icon: section.icon,
      command: () => router.push(section.to),
    })),
    { label: 'Board', icon: 'pi pi-th-large', command: () => router.push({ name: 'boards' }) },
  ]
})
</script>

<template>
  <Menubar :model="items" class="top-bar">
    <template #start>
      <RouterLink to="/" class="app-title" data-testid="app-title">Spesucce</RouterLink>
    </template>
    <template #end>
      <div class="end">
        <BoardSwitcher v-if="auth.isAuthenticated && boards.boards.length > 0" />
        <Button
          v-if="auth.isAuthenticated"
          icon="pi pi-th-large"
          aria-label="Board"
          severity="secondary"
          text
          class="mobile-only"
          @click="router.push({ name: 'boards' })"
        />
        <Button
          v-if="auth.isAuthenticated"
          icon="pi pi-sign-out"
          aria-label="Esci"
          severity="secondary"
          text
          data-testid="logout"
          @click="auth.logout()"
        />
      </div>
    </template>
  </Menubar>

  <main
    :class="[
      'container',
      { 'with-bottom-nav': auth.isAuthenticated && boards.currentBoardId !== null },
    ]"
  >
    <RouterView />
  </main>

  <BottomNav v-if="auth.isAuthenticated" />

  <Toast position="bottom-center" />
  <ConfirmDialog />
</template>

<style scoped>
.app-title {
  font-weight: 700;
  font-size: 1.15rem;
  padding: 0 0.5rem;
  color: inherit;
  text-decoration: none;
}

.end {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.top-bar {
  position: sticky;
  top: 0;
  z-index: 900;
  padding-top: max(0.5rem, env(safe-area-inset-top));
  padding-left: max(0.5rem, env(safe-area-inset-left));
  padding-right: max(0.5rem, env(safe-area-inset-right));
  border-radius: 0;
  border-width: 0 0 1px;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem max(1rem, env(safe-area-inset-right)) 1rem max(1rem, env(safe-area-inset-left));
}

.mobile-only {
  display: none;
}

/* Su mobile le sezioni stanno nella barra in basso: il menu in alto mostra solo titolo, board e azioni */
@media (max-width: 768px) {
  .top-bar :deep(.p-menubar-button),
  .top-bar :deep(.p-menubar-root-list) {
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
