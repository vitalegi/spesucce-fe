<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import BoardSwitcher from '@/components/BoardSwitcher.vue'
import BottomNav from '@/components/BottomNav.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import OfflineBanner from '@/components/offline/OfflineBanner.vue'
import { useToast } from '@nuxt/ui/composables'
import { useConfirm } from '@/composables/confirm'
import { useOfflineSync } from '@/offline/useOfflineSync'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { useSessionStore } from '@/stores/session'
import { activeSection, boardSections } from '@/navigation'
import { colorVar } from '@/components/board/boardColors'

const auth = useAuthStore()
const session = useSessionStore()
const queue = useOfflineQueue()
const boards = useBoardsStore()
const toast = useToast()
const confirm = useConfirm()
const route = useRoute()
const router = useRouter()

// Le board si caricano appena l'app e' utilizzabile: con la sessione o, senza rete, in modalita' offline (FE-19)
watch(
  () => session.canUse,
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
  if (!session.canUse || boardId === null) return []
  return boardSections(boardId, boards.currentBoard?.features)
})
const active = computed(() => activeSection(route.name))

// Colore personale della board corrente (lo stesso mostrato dal selettore): tinge la barra in alto
const boardColor = computed(() => boards.currentBoard?.color ?? null)
const barStyle = computed(() =>
  boardColor.value ? { '--board-color': colorVar(boardColor.value) } : undefined,
)

// Coda offline (FE-19): si invia al ritorno della rete; un altro utente sul dispositivo ha la sua coda
useOfflineSync(({ sent, failed }) => {
  if (sent > 0)
    toast.add({
      color: 'success',
      title:
        sent === 1
          ? 'Inviata 1 operazione salvata offline'
          : `Inviate ${sent} operazioni salvate offline`,
      duration: 3000,
    })
  if (failed > 0)
    toast.add({
      color: 'error',
      title:
        failed === 1
          ? "1 operazione salvata offline e' stata rifiutata: correggila o scartala"
          : `${failed} operazioni salvate offline sono state rifiutate: correggile o scartale`,
      duration: 6000,
    })
})
watch(
  () => session.remembered?.sub,
  () => queue.reload(),
)

/** Logout: il dispositivo dimentica utente, dati offline e coda; con operazioni non inviate chiede conferma. */
function logout() {
  const exit = () => {
    session.forget()
    auth.logout()
  }
  if (queue.pendingCount === 0) return exit()
  confirm.require({
    header: 'Uscire senza inviare?',
    message: `${queue.pendingCount} operazioni salvate offline non sono ancora state inviate: uscendo vengono perse.`,
    acceptLabel: 'Esci e perdi le operazioni',
    danger: true,
    accept: exit,
  })
}
</script>

<template>
  <UApp :toaster="{ position: 'bottom-center' }">
    <header class="top-bar" :class="{ tinted: boardColor }" :style="barStyle">
      <RouterLink to="/" class="app-title" data-testid="app-title">Spesucce</RouterLink>
      <nav v-if="sections.length > 0" class="sections" aria-label="Sezioni della board">
        <UButton
          v-for="section in sections"
          :key="section.key"
          :to="section.to"
          :label="section.label"
          :title="section.label"
          :icon="section.icon"
          class="section-btn"
          :color="active === section.key ? 'primary' : 'neutral'"
          variant="ghost"
          :aria-current="active === section.key ? 'page' : undefined"
        />
        <UButton
          :to="{ name: 'boards' }"
          label="Board"
          title="Board"
          icon="i-lucide-layout-grid"
          color="neutral"
          variant="ghost"
          class="section-btn"
        />
      </nav>
      <div class="end">
        <BoardSwitcher v-if="session.canUse && boards.boards.length > 0" />
        <UButton
          v-if="session.canUse"
          icon="i-lucide-layout-grid"
          aria-label="Board"
          color="neutral"
          variant="ghost"
          class="mobile-only icon-btn"
          @click="router.push({ name: 'boards' })"
        />
        <UButton
          v-if="session.canUse"
          icon="i-lucide-user"
          aria-label="Profilo"
          color="neutral"
          variant="ghost"
          class="icon-btn"
          data-testid="profile"
          @click="router.push({ name: 'profile' })"
        />
        <UButton
          v-if="session.canUse"
          icon="i-lucide-log-out"
          aria-label="Esci"
          color="neutral"
          variant="ghost"
          class="icon-btn"
          data-testid="logout"
          @click="logout"
        />
      </div>
    </header>
    <OfflineBanner />

    <main
      :class="[
        'container',
        { 'with-bottom-nav': session.canUse && boards.currentBoardId !== null },
      ]"
    >
      <RouterView />
    </main>

    <BottomNav v-if="session.canUse" />
    <ConfirmDialog />
  </UApp>
</template>

<style scoped>
/* Colore personale della board: sfondo tenue (si adatta a tema chiaro e scuro) e bordo pieno */
.top-bar.tinted {
  background: color-mix(in oklab, var(--board-color) 14%, var(--ui-bg));
  border-bottom: 3px solid var(--board-color);
}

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
  flex-shrink: 0;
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
  /* su schermi medi le voci vanno a capo invece di spingere fuori le icone di destra */
  min-width: 0;
}

.end {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
  /* la barra non deve mai superare lo schermo: si stringe il selettore della board (nome troncato), non le icone */
  min-width: 0;
}

.end > :not(.board-switcher) {
  flex-shrink: 0;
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

  .end {
    gap: 0.25rem;
  }

  .container {
    padding-top: 0.75rem;
  }

  .container.with-bottom-nav {
    padding-bottom: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom) + 5rem);
  }
}

/* desktop: le icone di destra hanno sempre il loro spazio, sono le voci delle sezioni ad andare a capo */
@media (min-width: 769px) {
  .end {
    flex-shrink: 0;
  }
}

/* schermi medi (tablet): le sezioni restano su una riga con le sole icone; il nome resta per gli screen reader */
@media (min-width: 769px) and (max-width: 1279px) {
  .section-btn :deep(span:not(.iconify)) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

/* telefoni molto stretti (320 px): il titolo lascia spazio al selettore e alle icone */
@media (max-width: 359px) {
  .app-title {
    display: none;
  }
}
</style>
