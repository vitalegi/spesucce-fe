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
        // Il menu aperto di una select e' largo quanto il suo contenuto: almeno quanto il campo, al massimo
        // 20rem e mai oltre lo schermo. Di default sarebbe largo esattamente quanto il campo, e su mobile con
        // campi stretti le voci risultavano tagliate ("Inter...").
        // La classe select-content serve a main.css: su mobile il menu diventa un overlay centrale.
        select: {
          slots: {
            content:
              'select-content w-max min-w-(--reka-select-trigger-width) max-w-[min(20rem,calc(100vw-1rem))]',
          },
        },
        selectMenu: {
          slots: {
            content:
              'select-content w-max min-w-(--reka-combobox-trigger-width) max-w-[min(20rem,calc(100vw-1rem))]',
          },
        },
      },
      // Tema chiaro o scuro secondo il sistema (classe `dark` su <html>, preferenza in localStorage `vueuse-color-scheme`);
      // la classe e' impostata prima dell'avvio da public/color-mode.js, per evitare il lampo di tema chiaro.
      colorMode: true,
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
      // Servizio condiviso `auth` in locale (profilo per l'host localhost): prima di '/api', senza riscrittura del path
      '/api/auth': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
