<script setup lang="ts">
import { computed } from 'vue'
import { online } from '@/offline/network'
import { useAuthStore } from '@/stores/auth'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { useSessionStore } from '@/stores/session'

/**
 * Stato offline (FE-19): senza rete avvisa che i dati sono quelli dell'ultimo aggiornamento e che le nuove
 * operazioni si inviano al ritorno della rete; con la rete ma senza sessione chiede di accedere per inviare la coda.
 */
const auth = useAuthStore()
const queue = useOfflineQueue()
const session = useSessionStore()

const count = computed(() =>
  queue.pendingCount === 1
    ? '1 operazione da inviare'
    : `${queue.pendingCount} operazioni da inviare`,
)
const mustSignIn = computed(
  () =>
    online.value && !auth.isAuthenticated && session.remembered !== null && queue.pendingCount > 0,
)
</script>

<template>
  <div v-if="!online" class="banner offline" role="status" data-testid="offline-banner">
    <UIcon name="i-lucide-wifi-off" class="icon" aria-hidden="true" />
    <span>
      <strong>Sei offline.</strong> Vedi i dati dell'ultimo aggiornamento; nuovi movimenti,
      trasferimenti e ricorrenze si salvano sul dispositivo e si inviano al ritorno della rete.
      <template v-if="queue.pendingCount > 0"> {{ count }}.</template>
    </span>
  </div>
  <div v-else-if="mustSignIn" class="banner" role="status" data-testid="offline-banner">
    <UIcon name="i-lucide-cloud-upload" class="icon" aria-hidden="true" />
    <span>{{ count }}: accedi per inviarle.</span>
    <UButton label="Accedi" size="sm" data-testid="offline-login" @click="auth.login()" />
  </div>
</template>

<style scoped>
.banner {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem max(1rem, env(safe-area-inset-left));
  font-size: 0.875rem;
  background: var(--ui-bg-elevated);
  border-bottom: 1px solid var(--ui-border);
}

.banner.offline {
  background: color-mix(in srgb, var(--ui-warning) 15%, var(--ui-bg));
}

.icon {
  flex-shrink: 0;
  width: 1.1rem;
  height: 1.1rem;
}
</style>
