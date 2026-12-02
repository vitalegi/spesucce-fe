<script setup lang="ts">
import AppMessage from '@/components/common/AppMessage.vue'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { boardsApi } from '@/api/boards'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'

const props = defineProps<{ token: string }>()

const auth = useAuthStore()
const boards = useBoardsStore()
const router = useRouter()
const error = ref<string | null>(null)

/** Dopo il login la callback riapre questo invito. */
function login() {
  void auth.login({ redirectTo: `/invite/${props.token}` })
}

onMounted(async () => {
  if (!auth.isAuthenticated) return
  try {
    const board = await boardsApi.acceptInvite(props.token)
    boards.upsert(board)
    boards.select(board.id)
    await router.replace({ name: 'entries', params: { boardId: board.id } })
  } catch (e) {
    error.value = errorMessage(e)
  }
})
</script>

<template>
  <section class="centered" data-testid="invite-view">
    <h1>Invito a una board</h1>
    <template v-if="!auth.isAuthenticated">
      <p>Accedi per accettare l'invito.</p>
      <UButton label="Accedi" icon="i-lucide-log-in" @click="login" />
    </template>
    <AppMessage v-else-if="error" severity="error">{{ error }}</AppMessage>
    <p v-else>Accettazione in corso…</p>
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
