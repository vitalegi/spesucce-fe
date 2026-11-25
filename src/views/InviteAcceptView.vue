<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'
import { boardsApi } from '@/api/boards'
import { POST_LOGIN_REDIRECT_KEY, useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'

const props = defineProps<{ token: string }>()

const auth = useAuthStore()
const boards = useBoardsStore()
const router = useRouter()
const error = ref<string | null>(null)

function login() {
  void auth.login()
}

onMounted(async () => {
  if (!auth.isAuthenticated) {
    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, `/invite/${props.token}`)
    } catch {
      // senza storage l'utente dovra' riaprire il link dopo il login
    }
    return
  }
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
      <Button label="Accedi" icon="pi pi-sign-in" @click="login" />
    </template>
    <Message v-else-if="error" severity="error">{{ error }}</Message>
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
