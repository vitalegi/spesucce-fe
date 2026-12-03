# spesucce-fe

Frontend di Spesucce (spese personali e condivise), PWA. Backend: `vitalegi/spesucce-be`.

Contesto complessivo del progetto (decisioni, stato delle issue, indicazioni per le sessioni cloud):
[`docs/CONTEXT.md`](docs/CONTEXT.md), identico nei due repository: aggiornarlo in entrambi.

Documentazione: [`docs/`](docs/README.md) (architettura e test).

## Stack
- Vue 3 + TypeScript + Vite, pnpm
- **Nuxt UI v4** (modalita' Vue, senza Nuxt) + **Tailwind v4**, icone Lucide incluse nella build, Pinia, Vue Router.
  [superato] PrimeVue 5 + primeicons.
- Stack standard, architettura e convenzioni comuni: `vitalegi/platform-3`
  ([`docs/frontend-stack.md`](https://github.com/vitalegi/platform-3/blob/main/docs/frontend-stack.md), [`docs/architecture.md`](https://github.com/vitalegi/platform-3/blob/main/docs/architecture.md));
  qui la sintesi operativa. Codice condiviso in `vitalegi/vue-kit`.
- Login e API da `@vitalegi/auth-cognito` e `@vitalegi/api-client` (GitHub Packages, `.npmrc` con il solo registry;
  token nella config utente / CI). Componenti comuni in `src/components/common/` (conferme, date, importi, paginazione).
- Vitest + @vue/test-utils + jsdom; ESLint + oxlint + Prettier
- PWA: `public/manifest.webmanifest` scritto a mano; `sw.js` generato in build (`build/serviceWorker.ts`, nessun
  plugin) con la cache dell'app per l'uso offline (FE-19, eccezione allo stack comune). Offline: cache delle GET,
  coda delle nuove operazioni e sessione offline dell'ultimo utente (`src/offline/`, `docs/architecture.md`)
- Grafici: Chart.js con vue-chartjs (`stats/BarChart.vue`, `stats/LineChart.vue`)

## Regole di lavoro
- Richieste non chiare: **fermarsi e chiedere prima di lavorare**. Se una richiesta si puo' leggere in piu' modi che
  porterebbero a lavoro diverso, fare una domanda breve con le opzioni, anche se una lettura sembra la piu' probabile.
  Sui dettagli con una scelta ovvia si procede e lo si dice. Eccezione: le attivita' automatiche (es. l'aggiornamento
  librerie del sabato) non hanno nessuno a cui chiedere: scelgono l'opzione piu' prudente e la segnalano nel riepilogo.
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
- Login PKCE sulla Hosted UI Cognito (`stores/auth.ts` = `defineAuthStore` di auth-cognito), callback su `/callback`, refresh token in cookie httpOnly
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
- Processo attuale, da portare allo standard di platform-3 (GitHub Actions + GHCR) con FE-28:
- Versione impostata da `spesucce-be/deploy/script/bump-version.ps1` (unica per BE e FE, tag `vX.Y.Z` in entrambi).
- Immagine: `deploy/script/build-and-push-frontend.ps1 -baseDir <cartella dei due repo> -version X.Y.Z` compila sul PC
  con `.env.production.local` (variabili di produzione, non versionato) e pubblica `vitalegi/spesucce-fe:X.Y.Z`
  (+ `latest`) su Docker Hub per amd64 e arm64. Sul Raspberry `/opt/stacks/spesucce/release.sh X.Y.Z` (stack
  versionato in platform-3 `stacks/spesucce`). Dettagli in
  [`docs/release.md`](docs/release.md).
