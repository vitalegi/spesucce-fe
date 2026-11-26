# spesucce-fe

Frontend di Spesucce (spese personali e condivise), PWA. Backend: `vitalegi/spesucce-be`.

Contesto complessivo del progetto (decisioni, stato delle issue, indicazioni per le sessioni cloud):
[`docs/CONTEXT.md`](docs/CONTEXT.md), identico nei due repository: aggiornarlo in entrambi.

Documentazione: [`docs/`](docs/README.md) (architettura e test).

## Stack
- Vue 3 + TypeScript + Vite, pnpm
- PrimeVue 5 (tema Aura), primeicons, Pinia, Vue Router. PrimeVue 5 e' sotto PrimeUI License: chiave Community in
  `VITE_PRIMEUI_LICENSE` (senza, compare un avviso). Una migrazione ad altra libreria e' da valutare in futuro.
- Vitest + @vue/test-utils + jsdom; ESLint + oxlint + Prettier
- PWA: `public/manifest.webmanifest` e `public/sw.js` scritti a mano (nessun plugin)
- Grafici (da FE-10): Chart.js tramite il componente `Chart` di PrimeVue

## Regole di lavoro
- **TDD**: prima il test che fallisce, poi il codice.
- Test strutturati con blocchi annidati `describe('given …')` / `describe('when …')` / `it('then …')`.
- Test in cartelle `__tests__/` accanto al codice; polyfill jsdom in `src/test/setup.ts`.
- Ogni test ha **almeno un'asserzione** e verifica un comportamento del codice (chiamate con parametri calcolati,
  trasformazioni, formattazione, stato derivato, gestione errori), mai solo i dati messi nei mock.
- **Nuove librerie: chiedere prima** di aggiungerle a `package.json`.
- **Ogni funzionalita' va documentata** in `docs/` (architettura: rotte, viste, componenti, store, flussi) nello
  stesso commit.
- Branch principale: `main`.

## Autenticazione
- Login PKCE sulla Hosted UI Cognito (`stores/auth.ts`), callback su `/callback`, refresh token in cookie httpOnly
  gestito dal backend; `apiClient.ts` aggiunge gli header e ritenta una volta dopo un refresh su 401.
- Variabili in `.env.local` (vedi `.env.example`).
- **Login simulato (solo sandbox di Claude):** `VITE_SANDBOX_USER=<sub>` con il backend avviato in profilo `sandbox`;
  le chiamate portano l'header `X-Sandbox-User`.
- Nei test: `stubFetch()` / `fakeResponse()` da `src/test/http.ts` (mock tipizzati, richiesti da oxlint).

## Comandi
- `pnpm dev` (proxy `/api` verso `http://localhost:8080`)
- `pnpm exec vitest run`, `pnpm lint`, `pnpm format`, `pnpm build` (include type-check)
- `node scripts/bump-deps.mjs` (report) / `--apply` (patch e minor verificati con i controlli della CI e `pnpm audit`;
  major solo riportate): dettagli in [`docs/dependencies.md`](docs/dependencies.md); test con
  `node --test scripts/__tests__/*.test.mjs`

## Deploy
- La build avviene sul PC (`pnpm build`); `dist/`, `docker/nginx.conf` e `docker/Dockerfile` vengono copiati
  sul Raspberry e l'immagine si costruisce li'.
- Aggiornare solo l'immagine padre: `docker compose build --pull && docker compose up -d`, senza rifare la build.
