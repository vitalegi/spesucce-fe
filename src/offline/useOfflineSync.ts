import { watch } from 'vue'
import { online } from './network'
import { useAuthStore } from '@/stores/auth'
import { useOfflineQueue } from '@/stores/offlineQueue'
import { useSessionStore } from '@/stores/session'

/**
 * Sincronizzazione della coda offline (FE-19), da usare una volta in App:
 * - quando torna la rete dopo la modalita' offline si rinnova la sessione dal cookie di refresh (se non si puo',
 *   il banner chiede di accedere);
 * - con rete e sessione attiva la coda si invia (all'avvio, al ritorno della rete, dopo il login).
 * `onResult` riceve l'esito di ogni invio (per gli avvisi).
 */
export function useOfflineSync(onResult?: (result: { sent: number; failed: number }) => void) {
  const auth = useAuthStore()
  const queue = useOfflineQueue()
  const session = useSessionStore()

  async function trySync() {
    if (!online.value || !auth.isAuthenticated || queue.toSendCount === 0 || queue.syncing) return
    onResult?.(await queue.sync())
  }

  watch(online, (now, before) => {
    if (now && !before && !auth.isAuthenticated && session.remembered) void auth.refresh()
  })
  watch([online, () => auth.isAuthenticated], () => void trySync(), { immediate: true })

  return { trySync }
}
