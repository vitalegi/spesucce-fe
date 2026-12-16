<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from '@nuxt/ui/composables'
import AppMessage from '@/components/common/AppMessage.vue'
import { usersApi } from '@/api/users'
import { useAuthStore } from '@/stores/auth'
import { errorMessage } from '@/composables/errors'

const auth = useAuthStore()
const toast = useToast()

const displayName = ref(auth.user?.displayName ?? auth.user?.username ?? '')
const saving = ref(false)
const error = ref<string | null>(null)

/** Salva il nome visualizzato: vuoto torna allo username di Cognito (lo decide il backend). */
async function save() {
  saving.value = true
  error.value = null
  try {
    const user = await usersApi.updateMe(displayName.value)
    auth.user = user
    displayName.value = user.displayName ?? user.username ?? ''
    toast.add({ color: 'success', title: 'Profilo aggiornato', duration: 2500 })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section data-testid="profile-view">
    <h1>Profilo</h1>
    <p class="meta">
      Utente: <strong>{{ auth.user?.username ?? auth.user?.sub }}</strong>
    </p>
    <form class="form" @submit.prevent="save">
      <label>
        Nome visualizzato
        <UInput
          v-model="displayName"
          maxlength="100"
          placeholder="Vuoto = nome utente"
          data-testid="display-name"
        />
      </label>
      <UButton type="submit" label="Salva" icon="i-lucide-check" :loading="saving" />
    </form>
    <p class="meta">
      È il nome che gli altri membri vedono nelle board, nello storico e come autore dei movimenti.
    </p>
    <AppMessage v-if="error" severity="error" data-testid="profile-error">{{ error }}</AppMessage>
  </section>
</template>

<style scoped>
.form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
  margin: 1rem 0 0.5rem;
}

.form label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.meta {
  color: var(--ui-text-muted);
}
</style>
