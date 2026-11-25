import './assets/main.css'
import 'primeicons/primeicons.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import Aura from '@primeuix/themes/aura'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PrimeVue, {
  theme: {
    preset: Aura,
  },
  // PrimeVue 5: chiave della licenza PrimeUI (Community), senza la quale compare un avviso
  license: import.meta.env.VITE_PRIMEUI_LICENSE,
})
app.use(ToastService)
app.use(ConfirmationService)

useAuthStore().startProactiveRefresh()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Registrazione service worker fallita', error)
    })
  })
}

app.mount('#app')
