<script setup lang="ts">
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSessionStore } from '@/stores/session'
import { useBoardsStore } from '@/stores/boards'

const auth = useAuthStore()
const session = useSessionStore()
const boards = useBoardsStore()
const router = useRouter()

// Utente autenticato (o in modalita' offline): si va ai movimenti della board corrente, o all'elenco se non ne ha
watch(
  () => [session.canUse, boards.loaded] as const,
  ([authenticated, loaded]) => {
    if (!authenticated || !loaded) return
    if (boards.currentBoardId !== null) {
      void router.replace({ name: 'entries', params: { boardId: boards.currentBoardId } })
    } else {
      void router.replace({ name: 'boards' })
    }
  },
  { immediate: true },
)
</script>

<template>
  <section class="centered" data-testid="home-view">
    <h1>Spesucce</h1>
    <p>Spese personali e condivise.</p>
    <UButton v-if="!session.canUse" label="Accedi" icon="i-lucide-log-in" @click="auth.login()" />
  </section>
</template>

<style scoped>
.centered {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding-top: 3rem;
  text-align: center;
}
</style>
