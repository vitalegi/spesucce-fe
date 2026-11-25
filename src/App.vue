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
    {
      label: 'Movimenti',
      icon: 'pi pi-list',
      command: () => router.push({ name: 'entries', params: { boardId } }),
    },
    {
      label: 'Trasferimenti',
      icon: 'pi pi-arrow-right-arrow-left',
      command: () => router.push({ name: 'transfers', params: { boardId } }),
    },
    {
      label: 'Statistiche',
      icon: 'pi pi-chart-bar',
      command: () => router.push({ name: 'stats', params: { boardId } }),
    },
    {
      label: 'Obiettivi',
      icon: 'pi pi-percentage',
      command: () => router.push({ name: 'goals', params: { boardId } }),
    },
    {
      label: 'Impostazioni',
      icon: 'pi pi-cog',
      command: () => router.push({ name: 'board-settings', params: { boardId } }),
    },
    { label: 'Board', icon: 'pi pi-th-large', command: () => router.push({ name: 'boards' }) },
  ]
})
</script>

<template>
  <Menubar :model="items">
    <template #start>
      <RouterLink to="/" class="app-title" data-testid="app-title">Spesucce</RouterLink>
    </template>
    <template #end>
      <div class="end">
        <BoardSwitcher v-if="auth.isAuthenticated && boards.boards.length > 0" />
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

  <main class="container">
    <RouterView />
  </main>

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

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}
</style>
