import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ui from '@nuxt/ui/vue-plugin'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import { installNetworkListeners } from './offline/network'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ui)

// La sessione si ripristina dal cookie di refresh nella guard del router (installAuthGuard);
// qui parte solo il rinnovo periodico del token, attivo mentre c'e' una sessione.
useAuthStore().startProactiveRefresh()

// Rete: eventi online/offline per la modalita' offline (FE-19)
installNetworkListeners()

// Service worker con la cache dell'app (FE-19): solo nella build, in sviluppo non esiste
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Registrazione service worker fallita', error)
    })
  })
}

app.mount('#app')
