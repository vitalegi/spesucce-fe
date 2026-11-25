<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Message from 'primevue/message'
import { takePostLoginRedirect, useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const error = ref<string | null>(null)

onMounted(async () => {
  const code = route.query.code as string | undefined
  if (!code) {
    error.value = 'Codice di autorizzazione mancante'
    return
  }
  try {
    await auth.handleCallback(code)
    auth.startProactiveRefresh()
    const redirect = takePostLoginRedirect()
    await router.replace(redirect ?? { name: 'home' })
  } catch {
    error.value = 'Accesso non riuscito, riprova'
  }
})
</script>

<template>
  <section class="centered" data-testid="callback-view">
    <Message v-if="error" severity="error">{{ error }}</Message>
    <p v-else>Accesso in corso…</p>
  </section>
</template>

<style scoped>
.centered {
  display: flex;
  justify-content: center;
  padding-top: 4rem;
}
</style>
