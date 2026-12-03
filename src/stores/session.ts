import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAuthStore } from './auth'
import { online } from '@/offline/network'
import { clearOfflineData, rememberedUser, rememberUser } from '@/offline/storage'

/**
 * Sessione dell'app: quella Cognito (auth) oppure, senza rete, la modalita' offline dell'ultimo utente che ha fatto
 * l'accesso su questo dispositivo (i token restano solo in memoria e offline non si possono rinnovare). In modalita'
 * offline si leggono i dati salvati e si accodano nuove operazioni; al ritorno della rete si rinnova la sessione.
 */
export const useSessionStore = defineStore('session', () => {
  const auth = useAuthStore()
  const remembered = ref(rememberedUser())

  watch(
    () => auth.user,
    (user) => {
      if (!user) return
      rememberUser(user)
      remembered.value = rememberedUser()
    },
    { immediate: true },
  )

  const offlineMode = computed(
    () => !auth.isAuthenticated && !online.value && remembered.value !== null,
  )
  const canUse = computed(() => auth.isAuthenticated || offlineMode.value)

  /** Logout: il dispositivo dimentica l'utente, la cache e la coda. */
  function forget() {
    clearOfflineData()
    remembered.value = null
  }

  return { remembered, offlineMode, canUse, forget }
})
