# Spesucce — Contesto di lavoro per una nuova sessione

> Aggiornato al 25/11/2026 (dopo BE-13…BE-18 e FE-08…FE-15). Riassume decisioni, stato, convenzioni e indicazioni pratiche raccolte nelle sessioni
> precedenti. Le fonti più dettagliate restano i `CLAUDE.md` e le cartelle `docs/` dei due repository: in caso di
> dubbio vince quanto scritto lì e nel codice.

## 1. Il progetto

Webapp per spese personali e condivise che unisce:
- **Budget Buddy** (`vitalegi/budget-buddy`, SPA Quasar offline con IndexedDB): finanza personale, entrate, uscite,
  trasferimenti tra conti, grafici.
- **Cosucce** (`vitalegi/cosucce`, Spring Boot + Quasar): spese condivise tra più persone, percentuali di
  partecipazione per utente e calcolo di quanto ciascuno deve agli altri.

Alla fine si importeranno i dati di entrambe le applicazioni.

| Repository | Contenuto | Branch |
|---|---|---|
| `vitalegi/spesucce-be` | Backend Quarkus | `main` |
| `vitalegi/spesucce-fe` | Frontend Vue 3 + Nuxt UI (PWA) | `main` |
| `vitalegi/pathfinder` | Progetto di riferimento (stesso stack e stesso deploy), solo lettura | — |

In locale (PC Windows dell'utente) la cartella radice è `C:\a\projects\spesucce` con dentro `spesucce-be` e
`spesucce-fe`; la radice non è un repository e ha un proprio `CLAUDE.md`.

## 2. Stack

Spesucce segue lo **stack standard** e l'**architettura comune** delle applicazioni personali, descritti in
`vitalegi/platform-3` (privato): [`stack.md`](https://github.com/vitalegi/platform-3/blob/main/docs/stack.md), [`frontend-stack.md`](https://github.com/vitalegi/platform-3/blob/main/docs/frontend-stack.md),
[`architecture.md`](https://github.com/vitalegi/platform-3/blob/main/docs/architecture.md). Qui solo le specificità:

- backend Quarkus 4.0.1, `quarkus-mybatis` 3.0.0, MyBatis con il criterio annotazioni/XML di platform (§4);
- frontend con `@vitalegi/auth-cognito` e `@vitalegi/api-client` (vue-kit) da GitHub Packages (nella sessione cloud
  il token è il network secret `GITHUB_PACKAGES_TOKEN`); migrazione a Nuxt UI fatta il 02/12/2026 [superato PrimeVue 5
  con licenza PrimeUI Community];
- **eccezione allo standard**: modalità offline del frontend (FE-19, service worker con cache dell'app, cache delle
  GET, coda delle operazioni), elencata nelle eccezioni di platform;
- login, refresh e logout sono del servizio condiviso `auth` (`/api/auth/*`); il backend valida solo gli access token (passaggio fatto il 2026-12-12);
- PostgreSQL 18 già presente sul Raspberry.

## 3. Regole di lavoro (obbligatorie)

- Richieste non chiare: **fermarsi e chiedere prima di lavorare**. Se una richiesta si puo' leggere in piu' modi che
  porterebbero a lavoro diverso, fare una domanda breve con le opzioni, anche se una lettura sembra la piu' probabile.
  Sui dettagli con una scelta ovvia si procede e lo si dice. Eccezione: le attivita' automatiche (es. l'aggiornamento
  librerie del sabato) non hanno nessuno a cui chiedere: scelgono l'opzione piu' prudente e la segnalano nel riepilogo.
- **TDD**: prima il test che fallisce (verificare che fallisca), poi il codice.
- Test **given/when/then**:
  - backend: nomi `given_X_when_Y_then_Z`, corpo diviso in `// given`, `// when`, `// then`, asserzioni AssertJ;
  - frontend: blocchi annidati `describe('given …')` / `describe('when …')` / `it('then …')`.
- Ogni test ha **almeno un'asserzione** e verifiche con senso: si controlla un effetto del codice sotto test, mai
  soltanto che ricompaiano i dati messi nei mock.
- **Nuove librerie: chiedere prima** all'utente (vale anche per estensioni Quarkus e plugin Maven nel `pom.xml`).
- **Ogni funzionalità va documentata** nella cartella `docs/` del repository **nello stesso commit**
  (backend: modello dati, flussi, controllo accessi; frontend: rotte, viste, componenti, store, test).
- Ogni attività ha una issue GitHub; il commit che la completa termina con `Closes #<n>`. Un commit per issue,
  direttamente su `main`, poi push.
- Versioni delle dipendenze Maven solo in `dependencyManagement` / proprietà (nessuna `<version>` nelle dipendenze).
- Comunicare con l'utente in **italiano**.

## 4. Convenzioni tecniche

### Backend
- **Organizzazione per dominio** (approvata): `account`, `auth`, `board`, `category`, `common`, `entry`, `stats`, `tag`,
  `transfer`, `user`; in ogni pacchetto resource, service, mapper, DTO e righe.
- **Mapper MyBatis**: criterio dello stack standard (query statiche in annotazione su
  `it/vitalegi/spesucce/<dominio>/XMapper.java`, SQL dinamico e frammenti `<sql>`/`<include>` in
  `src/main/resources/it/vitalegi/spesucce/<dominio>/XMapper.xml`, parametri `#{...}`). `${...}` solo per proprietà di
  `<include>` o valori da whitelist (es. `EntrySort` per l'ORDER BY), mai input dell'utente.
- Righe DB: classi Lombok `@Data`; richieste: `record` validati con Bean Validation.
- Migrazioni Flyway `V0.0.<n>__descrizione.sql`; l'ultima è `V0.0.14__audit_log.sql`. Non modificare migrazioni già
  scritte: aggiungerne di nuove.
- Importi `NUMERIC(19,6)`, `BigDecimal`, validazione `@Digits(integer = 13, fraction = 6)`, sempre > 0: il segno di
  una entry dipende dal tipo della categoria.
- Errori: non membro → **404** (la board "non esiste"); member su azione da owner → **403**; duplicati (SQLSTATE 23505,
  `UniqueViolationMapper`) e vincoli di cancellazione → **409**; invito scaduto/usato → **410**; validazione → **400**.
- Accesso alle board sempre tramite `BoardAccess.requireMember/requireOwner`; utente corrente tramite
  `UserService.current()/currentId()` (creato al primo accesso dal `sub`).
- Test delle API: estendere `support.ApiTest` con `@QuarkusTest @TestProfile(SandboxProfile.class)`; `as("utente")`
  sceglie l'utente via header `X-Sandbox-User` (più utenti nello stesso test); helper `createBoard`, `join`,
  `createAccount`, `createCategory`, `createTag`; `database.execute/queryLong` per preparare scenari; il DB viene
  svuotato prima di ogni test; i numeri JSON si leggono come `BigDecimal`.

### Frontend
- Livelli: `views/` (pagine), `components/` (per area: `board/`, `entry/`), `stores/` (Pinia: `auth`, `boards`,
  `registry`), `api/` (una funzione per endpoint), `apiClient.ts`, `composables/` (errori, formattazione, azioni),
  `types/api.ts`, `config.ts`.
- La logica non banale va in funzioni pure accanto al componente (es. `entry/entryForm.ts`,
  `entry/entryTableQuery.ts`) e si testa senza montare la UI.
- Test: helper `src/test/http.ts` (`stubFetch`, `fakeResponse`, `callsTo`), `src/test/mount.ts` (`mountWithApp` con
  il plugin di Nuxt UI; modali nel body, lette con `inBody()`), polyfill in `src/test/setup.ts`. oxlint richiede mock tipizzati (`vi.fn<…>()`).
- I componenti espongono con `defineExpose` le azioni da usare nei test.
- Importi: UI con 2 decimali e separatore delle migliaia sempre presente ("1.500,00 €", `useGrouping: 'always'`);
  date `dd/mm/yyyy`.
- Prima di ogni commit eseguire **tutti** i controlli della CI: `pnpm exec oxlint . && pnpm exec eslint . &&
  pnpm exec prettier --check --experimental-cli src/ && pnpm exec vitest run && pnpm build`
  (in passato la CI è fallita per un file non formattato).

## 5. Dominio e decisioni prese

- **Board**: contiene account, categorie, tag, entry, trasferimenti. Valuta singola a livello di board (oggi tutto EUR;
  l'utente è indeciso se mantenerla o fissare EUR ovunque: per ora resta sulla board).
- **Account**: conto (board personali) o persona (board condivise); non legato a un utente; saldo iniziale;
  account preferito per utente+board.
- **Categoria**: `INCOME` o `EXPENSE`, tipo non modificabile dopo la creazione; nome univoco per board e tipo.
- **Tag**: N per entry; eliminare un tag lo toglie dalle entry.
- **Entry**: data, account, categoria, importo > 0, descrizione, tag; autore di creazione e modifica.
- **Trasferimento**: data, account origine ≠ destinazione, importo > 0, descrizione opzionale; **senza categoria**
  (in budget-buddy la categoria era solo una limitazione del software).
- **Modello trasferimenti B**: i trasferimenti contano nelle uscite nette per account
  (uscite nette = uscite + trasferimenti in uscita − trasferimenti in entrata) e quindi negli obiettivi; non entrano
  nelle statistiche per categoria né nel totale della board.
- **Ruoli**: owner (gestisce membri, regole di split/obiettivi, account/categorie/tag, cancella la board) e member
  (inserisce/modifica entry e trasferimenti su tutti gli account). Inviti via link monouso valido 7 giorni.
- Cancellazione board logica, eliminazione definitiva dopo 30 giorni (all'avvio dell'app). Account con entry o
  trasferimenti e categorie con entry non sono cancellabili (409).
- **Obiettivi** (BE-13/14, implementati: vedi `docs/flows.md` del backend):
  - percentuale per account, per intervallo di **date esatte** (es. 5/12/2026–25/12/2026, estremi inclusi);
  - un obiettivo **senza date vale sempre** (default) e cede a quelli con intervallo;
  - globali o per categoria; un obiettivo di categoria deve esistere per **tutti** gli account e vince sul globale;
  - calcolati sulle uscite nette a livello di board (modello B); il cashflow non entra negli obiettivi;
  - **saldo cumulato** per account su tutta la storia della board (speso − atteso), indipendente dal periodo scelto:
    entry e trasferimenti anche con data futura, occorrenze delle ricorrenze fino a oggi; mostrato come "gli altri
    ti devono X / devi Y / sei in pari" (come cosucce).
- **Ricorrenze** (BE-15, implementate): settimanali/mensili, data fine opzionale, occorrenze calcolate al volo (niente job né tabella
  di eccezioni); modifica "applica a tutte" o "solo questa e le future" (chiude la ricorrenza e ne crea una nuova). Le occorrenze contano come entry in elenco movimenti (fino a `to`
  o a oggi), saldi, statistiche e obiettivi.
- **Trasferimenti ricorrenti** (implementati): stesse regole delle ricorrenze (settimanali/mensili, fine opzionale,
  modifica ALL/FUTURE) in una tabella separata `transfer_recurrence`, così non finiscono mai tra le spese; le occorrenze
  contano come trasferimenti (elenco trasferimenti, saldi, statistiche per account, obiettivi), non in statistiche di
  spesa e cashflow. Nel frontend si gestiscono dalla sezione Ricorrenze.
- **Cashflow** (BE-16, implementato): una entry esistente si spalma su N mesi (`cashflowMonths`, 2–120) nella sola
  vista `/cashflow`; statistiche e obiettivi usano l'importo intero.
- **Audit log** (BE-17, implementato): ogni scrittura registra autore, azione e istantanea JSON; leggibile dai membri.
- **Account chiusi e categorie archiviate** (BE-20/FE-16, implementati): l'account ha una data di chiusura (default
  oggi; 409 se ha ricorrenze attive dopo quella data; toglie i preferiti), la categoria un flag `archived`. Non si
  usano in operazioni nuove (409; modificare un elemento che li usa già è permesso), restano in storico, filtri e
  tabelle; la linea del saldo si ferma alla chiusura; i grafici mostrano solo gli account movimentati nel periodo.
- **Funzionalità per board** (BE-24/FE-24, implementate): obiettivi opzionali (movimenti, ricorrenze e trasferimenti
  sempre attivi); disabilitarli con dati richiede conferma esplicita (409 con conteggio) e cancella gli obiettivi;
  endpoint delle funzionalità disabilitate in 404, voce di menu nascosta.
- **Colore personale della board** (implementato): ogni membro sceglie per sé un colore della palette Tailwind per
  ciascuna board (`PUT /boards/{id}/color`); il frontend tinge la barra in alto e mette un pallino accanto al nome
  nel selettore e nell'elenco, per distinguere le board a colpo d'occhio.
- **Nome visualizzato** (BE-22/FE-18, implementato): ogni utente sceglie il proprio nome dalla pagina profilo
  (`PUT /users/me`, vuoto = username Cognito); compare ovunque si mostra un utente (membri, audit log, autori di
  movimenti, trasferimenti e ricorrenze), anche per le righe già scritte.
- **Import** (BE-18, implementato): import CSV negli stessi formati dell'export (entry e trasferimenti). Gli importer
  dedicati per cosucce e budget-buddy, serviti per le migrazioni, sono stati rimossi a migrazioni concluse (issue #48).

### Decisioni aperte
- Dove/come mostrare lo stato degli obiettivi nelle board multi-utente (FE-11): ipotesi per account, visibile a tutti,
  evidenziando l'account preferito.
- Valuta: sulla board (attuale) o EUR fisso.
- Rimandati: notifiche di sforamento obiettivo, allegati/scontrini.

## 6. Stato delle issue

### Completate
- Backend: BE-01 setup, BE-02 autenticazione, BE-03 utenti, BE-04 board, BE-05 inviti e membri, BE-06 account,
  BE-07 categorie, BE-08 tag, BE-09 entry, BE-10 operazioni in blocco, BE-11 trasferimenti, BE-12 saldi e statistiche,
  BE-13 obiettivi, BE-14 stato obiettivi, BE-15 ricorrenze, BE-16 cashflow, BE-17 audit log, BE-18 import/export CSV,
  BE-20 account chiusi e categorie archiviate, BE-23 bulk su tag e descrizione, BE-24 funzionalità per board.
  309 test verdi.
- Frontend: FE-01 setup, FE-02 autenticazione, FE-03 layout e navigazione, FE-04 board e membri,
  FE-05 account/categorie/tag, FE-06 inserimento entry, FE-07 tabella entry, FE-08 operazioni in blocco,
  FE-09 trasferimenti, FE-10 statistiche e grafici, FE-11 obiettivi, FE-12 ricorrenze, FE-13 cashflow,
  FE-14 storico (audit log), FE-15 import/export CSV, FE-16 account chiusi e categorie archiviate, FE-20 grafici
  senza sfarfallio, FE-21 bulk su tag e descrizione, FE-24 funzionalità per board, migrazione a Nuxt UI e vue-kit, FE-22 ordinamento su mobile, FE-25 Ricorrenze come sezione, FE-26 uscite per categoria a ciambella, FE-27 andamento
  delle uscite per categoria, FE-19 uso offline (cache dell'app, coda delle nuove operazioni). 279 test verdi
  (i test di login e client API sono passati in vue-kit).
- Documentazione `docs/` in entrambi i repository; CI GitHub Actions verde.

### Aperte (ordine di lavoro concordato: tutte, in ordine)
| Backend | Frontend |
|---|---|
| #19 BE-19 Deploy | #17 FE-17 Colore e icona (dopo BE-21) |
| #21 BE-21 Colore e icona | #23 FE-23 Vista movimenti: layout dei filtri |
| #28 BE-25 Rilascio come pathfinder: immagini in GitHub Actions su GHCR | #33 FE-28 Rilascio come pathfinder: immagini in GitHub Actions su GHCR |

Le issue riportano descrizione, dipendenze e un paragrafo "Aggiornamento 25/11/2026" con le decisioni recenti.

## 7. Funzionalità implementate (API e UI)

Backend (prefisso `/api` lato frontend, rimosso dal proxy):
`/users/me`, `/boards` (CRUD, ruoli, `features`), `/boards/{id}/invites`, `/invites/{token}/accept`,
`/boards/{id}/members`, `/accounts` (+ `close`/`reopen`), `/favourite-account`, `/categories` (+ `archive`/`restore`), `/tags`, `/entries` (ricerca con filtri,
ordinamento date/amount/description/tag, paginazione), `/entries/bulk-delete|bulk-update`, `/transfers`,
`/balances`, `/stats/summary|trend|balance-trend`, `/goals` (+ `applicable`, `status`), `/recurrences`
(+ `occurrences`), `/cashflow`, `/audit`, `/export/*`, `/import/entries|transfers`. Dettagli nel `CLAUDE.md` e in `docs/flows.md` del backend.

Frontend: login PKCE e sessione, selettore della board corrente, pagina Board (elenco e creazione), Impostazioni
(Generale con funzionalità, Account con preferito e chiusura, Categorie con archiviazione, Tag, Membri con link d'invito, Import/Export, Storico), Movimenti (tabella
lazy con ricerca, filtri, ordinamento, operazioni in blocco, occorrenze delle ricorrenze, dialog con "spalma nel
cashflow"), Ricorrenze, Trasferimenti, Statistiche (Andamento con grafici Chart.js e Cashflow), Obiettivi (saldo
cumulato per account, stato del periodo, definizione).

## 8. Indicazioni pratiche per le sessioni cloud

- **Ambiente**: "spesucce" (personale), con `api.osv.dev` raggiungibile e uno script di setup che esegue
  `pnpm install` nel frontend e `./mvnw dependency:go-offline` nel backend.
- **Repository**: agganciarli con il tool `add_repo` (access "push") e clonarli in `/home/user/<repo>`.
- **Docker** non parte da solo ma serve ai test del backend (Postgres via Dev Services):
  `nohup dockerd >/tmp/dockerd.log 2>&1 &`, poi attendere `docker info`. Docker Hub a volte risponde 429: riprovare
  più tardi; l'immagine di test è `postgres:18.7`.
- **Login simulato** (solo sandbox, mai in produzione):
  - backend: `./mvnw quarkus:dev -Dquarkus.profile=dev,sandbox` (proprietà di build `spesucce.auth.sandbox.enabled`;
    nelle build normali il meccanismo non esiste), poi header `X-Sandbox-User: <sub>`;
  - frontend: `VITE_SANDBOX_USER=<sub> pnpm exec vite --port 5173`; tutte le chiamate portano l'header.
  - In locale l'utente usa una vera utenza Cognito.
- **Verifica nel browser**: Playwright è preinstallato (`require('playwright')`); conviene controllare ogni
  funzionalità UI contro il backend reale avviato in sandbox, oltre ai test unitari.
- **GitHub**: l'API GraphQL non è disponibile (`gh issue create` fallisce): usare la REST API, es.
  `gh api repos/vitalegi/<repo>/issues -f title=... -f body=...`, chiusura con PATCH `state=closed`.
- Le issue si chiudono da sole con `Closes #n` nel messaggio di commit.

## 9. Deploy (BE-19 in corso)

Il modello di riferimento (immagini in GitHub Actions su GHCR, convenzioni degli stack Docker, deploy manuale) è in
[`platform-3/docs/architecture.md`](https://github.com/vitalegi/platform-3/blob/main/docs/architecture.md#rilascio): spesucce ci è passato con BE-25/FE-28. Stato attuale:

- **Versione unica** per backend e frontend, con tag `vX.Y.Z` e release GitHub in entrambi i repository:
  `spesucce-be/deploy/script/bump-version.ps1 X.Y.Z` (script standard di tutte le applicazioni, vedi platform-3).
- **Immagini come pathfinder** (dal 2026-12-05, fase 1 del piano di platform-3): le costruisce GitHub Actions
  (`release.yml` di ciascun repository, sul tag `vX.Y.Z`) con il workflow condiviso di `platform-3-workflows`: CI,
  build `linux/arm64`, scansione Trivy, push su GHCR (`ghcr.io/vitalegi/spesucce-be`, `ghcr.io/vitalegi/spesucce-fe`,
  tag `X.Y.Z`, mai `latest`). I Dockerfile compilano in due stage (Maven / pnpm, poi JRE / nginx non-root). Il frontend
  legge dominio e client id di Cognito a runtime da `/api/auth/config`. Dettagli in `docs/release.md`.
- **[superato]** Copia dell'artefatto sul Raspberry con WinSCP e build dell'immagine sul Raspberry.
- Sul Raspberry: stack in `/opt/stacks/spesucce` (compose con i tag da `.env`, `update.sh`, `release.sh X.Y.Z`),
  versionato in `vitalegi/platform-3` [`stacks/spesucce`](https://github.com/vitalegi/platform-3/tree/main/stacks/spesucce) insieme a reverse proxy (`:8082`), tunnel e
  Postgres 18. Immagini da GHCR.
- Variabili backend: `QUARKUS_DATASOURCE_*`, `QUARKUS_OIDC_AUTH_SERVER_URL`, `QUARKUS_OIDC_CLIENT_ID`,
  `QUARKUS_OIDC_TOKEN_ISSUER`, `CORS_ORIGINS`. Il frontend non ha variabili di produzione.

## 10. Attività pianificata

"Aggiornamento librerie Spesucce": ogni sabato alle 2:57 (Europe/Rome) in una sessione nuova sull'ambiente
"spesucce". Cerca aggiornamenti Maven/pnpm escludendo alpha/beta/rc/milestone/snapshot; applica patch e minor solo se
non peggiorano le vulnerabilità HIGH/CRITICAL (OSV.dev per Maven, `pnpm audit` per npm) e se la build completa passa,
poi commit su `main` e controllo della CI. I salti di major non vengono applicati: apre una issue "Aggiornamenti major
da confermare" e aspetta la conferma dell'utente.

Backend e frontend sono due fasi indipendenti con commit separati: prima il backend (più semplice da aggiornare),
completato fino al push e all'esito della CI, poi il frontend. Un problema del frontend non blocca né annulla
l'aggiornamento del backend, e viceversa.

I criteri sono versionati negli script `scripts/bump-deps.mjs` dei due repository (`docs/dependencies.md`):
`node scripts/bump-deps.mjs --apply --report <file>` applica e verifica patch/minor e scrive il riepilogo (applicati,
scartati con motivo, major disponibili) da usare per il messaggio di commit e per la issue delle major.
