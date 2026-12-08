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

<!-- standard:inizio — copia di platform-3/docs/claude-md-standard.md: modificare lì, non qui -->
## Regole comuni

**Richieste**
- Richieste non chiare: **fermarsi e chiedere prima di lavorare**, con una domanda breve e le opzioni, anche se una
  lettura sembra la più probabile. Sui dettagli con una scelta ovvia si procede e si dice quale scelta è stata fatta.
  Le attività automatiche (es. l'aggiornamento delle librerie) non hanno nessuno a cui chiedere: scelgono l'opzione
  più prudente e la segnalano nel riepilogo.

**Git**
- Prima di staccare un branch: `git fetch` e allineare a `origin/main`. Un branch già mergiato non si riusa: si riparte da `main`.
- Prima di aprire una PR: `git fetch` e controllare di essere allineati a `origin/main` (rebase o merge), poi rilanciare i controlli.
- Preferire **un solo argomento per PR**; la PR segue il template del repository. Il merge lo fa il proprietario.
- Messaggi di commit in inglese.

**Test**
- **TDD**: prima il test che fallisce, poi il codice.
- Un test verifica un **effetto** del codice (risposta, stato del database, calcolo, chiamata con parametri calcolati,
  gestione di un errore), con asserzioni sensate; mai solo i dati preparati dal test, mai scritto per alzare la coverage.
  Ogni test ha almeno un'asserzione.
- Mai saltare, disabilitare o mettere in quarantena un test per avere la CI verde: si corregge il test o il codice.
- Prima di ogni commit si eseguono i controlli locali del repository (comandi in questo file).

**Dipendenze, documentazione, segreti**
- Nuove librerie o estensioni: **chiedere prima** (licenza MIT o Apache-2.0, nessuna chiave di licenza).
- La documentazione di una funzionalità va nello stesso commit.
- Mai segreti nei file. Nei repository pubblici nessuna informazione sull'infrastruttura (host, domini, ID, percorsi).
- Date in UTC; gli orari dati al proprietario sono in Europe/Rome (con CET/CEST).
<!-- standard:fine -->

## Regole specifiche
- Test strutturati con blocchi annidati `describe('given …')` / `describe('when …')` / `it('then …')`.
- Test in cartelle `__tests__/` accanto al codice; polyfill jsdom in `src/test/setup.ts`.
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
- Versione impostata da `spesucce-be/deploy/script/bump-version.ps1` (unica per BE e FE, tag `vX.Y.Z` in entrambi).
- Immagine: il tag avvia `release.yml` (CI, build `linux/arm64`, Trivy, push su `ghcr.io/vitalegi/spesucce-fe:X.Y.Z`,
  senza `latest`) con il workflow condiviso di `platform-3-workflows`. Transitorio: `VITE_COGNITO_DOMAIN`,
  `VITE_COGNITO_CLIENT_ID` e `VITE_REDIRECT_URI` sono variabili del repository GitHub passate come `ARG` (nel bundle).
- Sul Raspberry `/opt/stacks/spesucce/release.sh X.Y.Z` (stack versionato in platform-3 `stacks/spesucce`). Dettagli
  in [`docs/release.md`](docs/release.md).
