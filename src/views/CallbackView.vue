<script setup lang="ts">
import AppMessage from '@/components/common/AppMessage.vue'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
    // lo state OAuth arriva dalla Hosted UI e viene verificato; restituisce la pagina da riaprire
    const redirect = await auth.handleCallback(code, route.query.state as string | null)
    auth.startProactiveRefresh()
    await router.replace(redirect ?? { name: 'home' })
  } catch {
    error.value = 'Accesso non riuscito, riprova'
  }
})
</script>

<template>
  <section class="centered" data-testid="callback-view">
    <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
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
