# spesucce-fe

Frontend di Spesucce (spese personali e condivise), PWA. Backend: `vitalegi/spesucce-be`.

## Stack
- Vue 3 + TypeScript + Vite, pnpm
- PrimeVue 5 (tema Aura), primeicons, Pinia, Vue Router
- Vitest + @vue/test-utils + jsdom; ESLint + oxlint + Prettier
- PWA: `public/manifest.webmanifest` e `public/sw.js` scritti a mano (nessun plugin)
- Grafici (da FE-10): Chart.js tramite il componente `Chart` di PrimeVue

## Regole di lavoro
- **TDD**: prima il test che fallisce, poi il codice.
- Test strutturati con blocchi annidati `describe('given …')` / `describe('when …')` / `it('then …')`.
- Test in cartelle `__tests__/` accanto al codice; polyfill jsdom in `src/test/setup.ts`.
- **Nuove librerie: chiedere prima** di aggiungerle a `package.json`.
- Branch principale: `main`.

## Comandi
- `pnpm dev` (proxy `/api` verso `http://localhost:8080`)
- `pnpm exec vitest run`, `pnpm lint`, `pnpm format`, `pnpm build` (include type-check)

## Deploy
- La build avviene sul PC (`pnpm build`); `dist/`, `docker/nginx.conf` e `docker/Dockerfile` vengono copiati
  sul Raspberry e l'immagine si costruisce li'.
- Aggiornare solo l'immagine padre: `docker compose build --pull && docker compose up -d`, senza rifare la build.
