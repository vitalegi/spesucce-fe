<script setup lang="ts">
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'

const auth = useAuthStore()
const boards = useBoardsStore()
const router = useRouter()

// Utente autenticato: si va ai movimenti della board corrente, o all'elenco se non ne ha
watch(
  () => [auth.isAuthenticated, boards.loaded] as const,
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
    <Button
      v-if="!auth.isAuthenticated"
      label="Accedi"
      icon="pi pi-sign-in"
      @click="auth.login()"
    />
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
