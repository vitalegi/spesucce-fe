import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import vueDevTools from 'vite-plugin-vue-devtools'
import { serviceWorker } from './build/serviceWorker'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    ui({
      ui: {
        // stessi toni del tema Aura di PrimeVue usato in precedenza, come pathfinder
        colors: { primary: 'emerald', neutral: 'slate' },
      },
      // L'app e' sempre chiara: senza, Nuxt UI seguirebbe il tema scuro del sistema operativo.
      colorMode: false,
      // Le icone usate (scansione dei sorgenti, collezione @iconify-json/lucide) sono incluse nella
      // build: nessuna richiesta all'API di Iconify a runtime, coerente con il CSP. La scansione di default
      // non legge i file .ts: qui servono anche quelli (icone delle sezioni in navigation.ts).
      icon: {
        clientBundle: {
          scan: {
            globInclude: ['src/**/*.{vue,ts}'],
            globExclude: ['node_modules', 'dist', '**/__tests__/**'],
          },
        },
      },
    }),
    vueDevTools(),
    // service worker con la cache dell'app per l'uso offline (FE-19), solo in build
    serviceWorker(fileURLToPath(new URL('./build/service-worker.js', import.meta.url))),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    // Una sola copia di Vue, Pinia e Vue Router anche con i pacchetti @vitalegi collegati in locale (pnpm link).
    dedupe: ['vue', 'pinia', 'vue-router'],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
