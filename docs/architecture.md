# Architettura del frontend

PWA Vue 3 + TypeScript + **Nuxt UI v4** (modalità Vue, plugin Vite, senza Nuxt) + **Tailwind v4**, icone Lucide,
stato con Pinia, navigazione con Vue Router. Login e chiamate API con i pacchetti condivisi `@vitalegi/auth-cognito` e
`@vitalegi/api-client` (repository `vitalegi/vue-kit`). Stack comune, assunzioni e accorgimenti generali di Nuxt UI e Tailwind sono in
[`platform-3/docs/frontend-stack.md`](https://github.com/vitalegi/platform-3/blob/main/docs/frontend-stack.md): qui solo come li applica spesucce. Tutte le
chiamate al backend passano da `/api/...` (in sviluppo il proxy di Vite toglie il prefisso e inoltra a `localhost:8080`).

### Nuxt UI e stili
- Tema in `vite.config.ts`: `primary: emerald`, `neutral: slate` (gli stessi toni del vecchio tema Aura), app sempre
  segue il tema del sistema (`colorMode: true`). Componenti `U*` e composable (`useToast`) auto-importati:
  `components.d.ts` e `auto-imports.d.ts` sono generati e versionati.
- **Tema chiaro/scuro**: Nuxt UI mette la classe `dark` su `<html>` (preferenza in localStorage `vueuse-color-scheme`,
  valore `auto` = sistema). `public/color-mode.js`, caricato da `index.html` prima dell'app, applica la stessa regola
  per evitare il lampo di tema chiaro all'avvio; e' uno script esterno perche' il CSP ha `script-src 'self'`.
  **Colori solo dal tema**: variabili `--ui-*` (`--ui-bg`, `--ui-text`, `--ui-border`, ...), mai valori fissi; fanno
  eccezione ombre e colori dei dati dei grafici. Chart.js non legge le variabili CSS: `stats/chartTheme.ts` ne
  risolve testo e griglia all'avvio (un cambio di tema del sistema a pagina aperta si vede al ricaricamento).
- **Icone Lucide incluse nella build** (`@iconify-json/lucide`, `icon.clientBundle.scan`): nessuna richiesta all'API
  di Iconify, il CSP non cambia. La scansione è estesa ai file `.ts` (`src/**/*.{vue,ts}`): quella di default legge
  solo i `.vue` e le icone delle sezioni in `navigation.ts` sarebbero state chieste a `api.iconify.design`.
- `assets/main.css`: Tailwind e Nuxt UI, poi gli stili globali nel layer `base` (fuori dai layer sovrascriverebbero
  le utility dei componenti); titoli ripristinati dopo il preflight. Fuori dai layer solo il pulsante `.fab-mobile`,
  le celle delle tabelle col colore del testo normale e i bersagli di almeno 44 px su touch (`.icon-btn`).
- `#app` ha `class="isolate"`: modali e menu stanno in fondo al body e devono comparire sopra la barra sticky.
- Componenti comuni in `components/common/`: `ConfirmDialog` (con `composables/confirm.ts`, unico dialog di conferma
  montato in `App`; sta sopra gli altri modali con `z-[60]`, perché può aprirsi da dentro uno di loro, es. Elimina nel dialog di una ricorrenza), `SegmentedControl` (scelta tra poche opzioni: Uscita/Entrata, periodo), `DateField` (data con il
  selettore nativo del sistema: ruota delle date su iPhone), `DecimalInput` (numeri it-IT: importi a due decimali, percentuali degli obiettivi fino a sei; `step-snapping` disattivato, altrimenti il NumberField arrotonda all'intero, e il punto della tastiera vale come virgola dei decimali), `TablePager`
  (paginazione lato server con righe per pagina), `AppMessage` / `AppTag` (UAlert / UBadge con la severità).
- **Menu delle select** (`select` e `selectMenu` in `vite.config.ts`): il menu aperto è largo quanto il contenuto,
  almeno quanto il campo e al massimo `min(20rem, 100vw - 1rem)`. Di default Nuxt UI lo farebbe largo esattamente
  quanto il campo, e su mobile, con campi stretti, le voci venivano tagliate. Su mobile (≤ 768px) il menu è invece
  un overlay centrale (largo `100vw - 2rem`, max `24rem`, alto al massimo il 70% dello schermo) con la pagina velata
  dietro: la classe `select-content` aggiunta al contenuto è usata da `main.css`.
- **Nessuna ricerca nelle select**: tutte le `USelectMenu` (account, categorie, tag, ambito degli obiettivi, nei filtri,
  nei form e nelle operazioni in blocco) hanno `:search-input="false"`: si mostra l'elenco e si tocca la voce, senza
  campo di ricerca né tastiera che si apre su mobile.
- Le select ricevono le anagrafiche ridotte a `{ id, name }` (`composables/options.ts`): il campo `type` delle
  categorie ha un significato speciale per Nuxt UI.

## Livelli

```mermaid
flowchart TD
    V[views/] --> C[components/]
    V --> S[stores/]
    C --> S
    C --> A[api/]
    S --> A
    A --> AC[apiClient.ts]
    AC --> AU[stores/auth.ts]
    AC -.-> K["@vitalegi/api-client"]
    AU -.-> KA["@vitalegi/auth-cognito"]
    V --> CO[composables/]
    C --> CO
```

| Cartella | Ruolo |
|---|---|
| `views/` | pagine associate alle rotte; orchestrano componenti e store |
| `components/` | componenti riutilizzabili, raggruppati per area (`board/`, `entry/`, `transfer/`, …) |
| `stores/` | stato condiviso Pinia (sessione, board, anagrafiche) |
| `api/` | funzioni tipizzate che chiamano il backend (una per endpoint); `query.ts` costruisce le query string |
| `apiClient.ts` | `api` di `createAuthenticatedApiClient` (auth-cognito): header di autenticazione, un solo refresh per più 401, sessione scaduta → `/session-expired`, errori `ApiError` di `@vitalegi/api-client`; `api.json<T>(path, { method, body })` (JSON) o `{ text }` (`text/plain`), `api.fetch` per le risposte non JSON |
| `composables/` | utilità senza stato: messaggi d'errore, formattazione, periodi delle statistiche (`period.ts`), azioni sulle anagrafiche |
| `types/api.ts` | tipi delle risorse e delle richieste del backend |
| `stores/auth.ts` | `defineAuthStore<AuthUser>` di auth-cognito: dominio e client Cognito, `me` su `/api/users/me`, utente sandbox, chiavi di `sessionStorage` con prefisso `spesucce` |

La logica non banale dei componenti è estratta in funzioni pure accanto al componente (es. `entry/entryForm.ts`,
`entry/entryTableQuery.ts`), così si testa senza montare la UI.

## Rotte

| Percorso | Nome | Vista | Protetta |
|---|---|---|---|
| `/` | `home` | `HomeView`: pulsante Accedi; se autenticato porta ai movimenti della board corrente o all'elenco board | no |
| `/callback` | `callback` | `CallbackView`: completa il login PKCE, poi va alla home o al percorso salvato | no |
| `/invite/:token` | `invite` | `InviteAcceptView`: accetta l'invito; da anonimo salva il link per dopo il login | no |
| `/session-expired` | `session-expired` | `SessionExpiredView` | no |
| `/profile` | `profile` | `ProfileView`: username Cognito e nome visualizzato modificabile (`PUT /users/me`, vuoto = username); il risultato aggiorna `auth.user` | sì |
| `/boards` | `boards` | `BoardsView`: elenco (con il pallino del colore personale) e creazione board (con la scelta delle funzionalità: obiettivi opzionali, proposti attivi) | sì |
| `/boards/:boardId/entries` | `entries` | `EntriesView`: tabella movimenti (con le occorrenze delle ricorrenze già applicate) e dialog di inserimento/modifica; il click su un'occorrenza apre la sua ricorrenza | sì |
| `/boards/:boardId/recurrences` | `recurrences` | `RecurrencesView`: sezione Ricorrenze (FE-25): elenco delle ricorrenze e, sotto, dei trasferimenti ricorrenti, pulsante "Nuova" (stessa grafica di "Nuovo" in Movimenti), creazione e modifica dell'intera serie | sì |
| `/boards/:boardId/transfers` | `transfers` | `TransfersView`: tabella dei trasferimenti (con le occorrenze dei trasferimenti ricorrenti) e dialog di inserimento/modifica; il click su un'occorrenza apre il suo trasferimento ricorrente | sì |
| `/boards/:boardId/stats` | `stats` | `StatsView`: schede "Andamento" (periodo, totali, grafici, tabella per account) e "Cashflow" | sì |
| `/boards/:boardId/goals` | `goals` | `GoalsView`: saldo cumulato per account (le entrate contano come uscite negative), stato del periodo, definizione degli obiettivi; con gli obiettivi disabilitati sulla board solo un avviso | sì |
| `/boards/:boardId/settings` | `board-settings` | `BoardSettingsView`: schede Generale, Account, Categorie, Tag, Membri, Import/Export, Storico | sì |
| altro | `not-found` | `NotFoundView` | no |

La guardia globale (`router/index.ts`) al primo ingresso prova a rigenerare la sessione dal cookie di refresh, poi
manda alla home chi non è autenticato su una rotta con `meta.requiresAuth`. Il `boardId` nell'URL diventa la board
corrente (`App.vue`).

## Store

| Store | Stato | Responsabilità |
|---|---|---|
| `auth` | access/id token, utente (`/users/me`) | login PKCE, callback, refresh con coalescing e refresh proattivo ogni 5 minuti, logout, sessione scaduta, header di autenticazione (anche sandbox) |
| `boards` | elenco board, board corrente | caricamento dopo il login, board corrente ricordata in `localStorage` (fallback sulla prima), aggiornamenti locali dopo create/update/delete/accept; `isOwner` |
| `registry` | account, categorie, tag, account preferito della board corrente | caricamento per board (`ensureLoaded`), CRUD con ordinamento per nome, nomi da id per la tabella, chiusura/riapertura account e archiviazione categorie, opzioni per i form (`usableAccounts`, `usableCategoriesByType`) |

I movimenti non stanno in uno store: la tabella li chiede al server pagina per pagina.

## Componenti principali

| Componente | Cosa fa |
|---|---|
| `navigation.ts` | sezioni di una board (`boardSections`, senza quelle delle funzionalità disabilitate) e sezione attiva per rotta (`activeSection`), usate dal menu desktop e dalla barra in basso |
| `BottomNav` | su schermi ≤ 768px: barra fissa in basso con le sezioni della board (Movimenti, Ricorrenze, Trasferimenti, Statistiche, Obiettivi se abilitati, Impostazioni; etichette brevi come "Ricorr." e "Trasf."), con margine per la safe area di iOS |
| `App.vue` | barra con voci Movimenti / Ricorrenze / Trasferimenti / Statistiche / Obiettivi / Impostazioni / Board (su mobile solo titolo, board, icona Board, profilo e logout; le sezioni passano a `BottomNav`), `BoardSwitcher`, profilo (icona utente), logout; con una board corrente colorata la barra prende uno sfondo tenue di quel colore (`color-mix` con `--ui-bg`, quindi vale in chiaro e in scuro) e un bordo inferiore pieno; Toast e ConfirmDialog globali |
| `BoardSwitcher` | select della board corrente, con il pallino del colore personale; cambia board restando nella stessa sezione |
| `board/BoardGeneralPanel` | nome, valuta, funzionalità (obiettivi), cancellazione board (owner); colore personale |
| `board/BoardColorPicker` | colore personale della board (tutti i membri, solo per sé): 17 colori di Tailwind + nessuno, salvato al clic con `PUT /boards/{id}/color` |
| `board/BoardColorDot`, `board/boardColors.ts` | pallino del colore; palette con etichette e classi `bg-<colore>-500` scritte per intero (Tailwind le trova nel sorgente e genera anche le variabili `--color-<colore>-500` usate dalla barra) |
| `board/MembersPanel` | membri (nome visualizzato) con ruolo, rimozione (owner), link d'invito copiabile |
| `board/AccountsPanel` | account con saldo iniziale, stella per il preferito personale (non sui chiusi), "chiuso dal …", chiusura con data (default oggi) e riapertura per l'owner |
| `board/CategoriesPanel` | categorie divise in Uscite / Entrate, archiviazione e ripristino per l'owner |
| `board/TagsPanel` | tag della board |
| `board/EditableNameRow` | riga con rinomina inline ed eliminazione (usata dai pannelli anagrafiche) |
| `entry/EntryFormDialog` | dialog di inserimento/modifica: tipo, data, account (preferito di default), categoria filtrata per tipo, importo, descrizione, tag, "spalma nel cashflow su N mesi" (facoltativo, 2–120) |
| `entry/EntriesTable` | DataTable lazy: ricerca con debounce su tutta la prima riga, filtri tag/account/categoria insieme sulla seconda in tre colonne uguali, da PC e da mobile (FE-23), ordinamento e paginazione lato server, importi con segno, click per modificare, eliminazione; selezione multipla con barra delle operazioni in blocco; occorrenze delle ricorrenze marcate con l'icona ⟳ |

| `transfer/TransfersTable` | DataTable lazy dei trasferimenti (più recenti prima) con filtro per account (origine o destinazione), click per modificare, eliminazione; occorrenze dei trasferimenti ricorrenti marcate con l'icona ⟳, senza eliminazione |
| `transfer/TransferFormDialog` | dialog di inserimento/modifica: data, da (preferito di default), a, importo, descrizione; avviso se origine = destinazione |

| `recurrence/RecurrenceFormDialog` | dialog di una ricorrenza di movimenti o di trasferimenti (per una serie nuova il selettore Movimento/Trasferimento, che conserva frequenza, date, importo e descrizione già scritti; per un trasferimento "Da" e "A" al posto di account, categoria, tipo e tag): tipo, frequenza (mensile/settimanale), dal/al, account, categoria, importo, descrizione, tag, eliminazione; se aperta da un'occorrenza chiede "Tutte le occorrenze" o "Dal <data> in poi". Per una nuova serie anche la modalità "Totale a rate" (vedi sotto) |
| `cashflow/CashflowPanel` | cashflow mensile di un anno (navigazione avanti/indietro): grafico entrate/uscite, uscite per categoria a barre impilate e tabella con netto e netto progressivo |
| `csv/CsvPanel` | scheda "Import/Export": download CSV di movimenti e trasferimenti (tutti i membri); import per l'owner da testo incollato o file, nei formati Spesucce (movimenti/trasferimenti, come l'export), con esito ed errori per riga |
| `audit/AuditPanel` | storico delle modifiche (scheda "Storico" delle impostazioni, per tutti i membri): tabella paginata dal più recente con quando, chi, azione, tipo di elemento e riassunto; filtro per tipo di elemento |
| `PeriodPicker` | tipo di periodo (mese, anno, 30/90 giorni, tutto) e navigazione avanti/indietro, `v-model` su un `Period` |
| `goal/GoalStatusPanel` | saldo cumulato per account ("devi / ti devono / in pari"; il preferito per primo, evidenziato e in seconda persona) e tabella del periodo (speso, atteso, differenza), uscite senza obiettivo |
| `goal/GoalsPanel` | elenco degli obiettivi (ambito, validità, quote); l'owner crea, modifica, elimina |
| `goal/GoalFormDialog` | ambito (tutte le uscite o una categoria di uscita), "vale sempre" o intervallo di date, quota per ogni account con totale che deve fare 100% |
| `stats/StatsPanel` | selettore di periodo (mese, anno, 30/90 giorni, tutto) con navigazione avanti/indietro, riquadri entrate/uscite/netto, grafici (uscite per categoria, entrate e uscite nel tempo, saldo per account) e tabella per account (saldo, entrate, uscite, trasferimenti, uscite nette) |

I componenti mostrano le azioni da owner solo se `boards.isOwner`; il backend applica comunque i permessi.

## Flussi

### Login (`@vitalegi/auth-cognito`)
1. `auth.login({ redirectTo? })` genera `code_verifier` e `state`, li salva in `sessionStorage` e reindirizza alla
   Hosted UI Cognito. Da un link d'invito aperto da anonimo: `login({ redirectTo: '/invite/<token>' })`.
2. Cognito torna su `/callback?code=…&state=…`; `CallbackView` chiama `auth.handleCallback(code, state)`, che verifica
   lo `state` e scambia il codice tramite il backend (`POST /api/auth/callback`).
3. Il servizio `auth` restituisce l'access token (tenuto solo in memoria) e imposta il cookie httpOnly di refresh; lo store
   carica `/api/users/me`.
4. Si riapre la pagina restituita da `handleCallback` (solo path dello stesso sito) o la home.

Al primo ingresso `installAuthGuard` ripristina la sessione dal cookie di refresh e protegge le rotte con
`meta.requiresAuth`; `main.ts` avvia il refresh proattivo ogni 5 minuti.

### Chiamate API e sessione
`api` aggiunge `Authorization: Bearer …` (o `X-Sandbox-User` in sandbox). Più 401 contemporanei condividono un solo
refresh e la richiesta si ripete una volta; se la sessione non è recuperabile lo store si svuota e si va su
`/session-expired`. Gli errori HTTP diventano `ApiError(status, body)`; `composables/errors.ts` li traduce in
messaggi italiani.

### Inserimento di un movimento
`EntriesView` apre `EntryFormDialog`; il form parte come uscita di oggi sull'account preferito
(`entryForm.emptyForm`). Al salvataggio si crea o modifica l'entry e la tabella si ricarica dalla prima pagina.

### Funzionalità della board
Movimenti, ricorrenze e trasferimenti sono sempre attivi; gli obiettivi sono opzionali (`board.features.goals`,
assente = attivi). Si scelgono alla creazione (`BoardsView`) e l'owner li cambia in Impostazioni → Generale
(`PUT /boards/{id}/features`). Se disabilitarli cancellerebbe obiettivi il backend risponde 409 con il conteggio:
`BoardGeneralPanel` avvisa che verranno eliminati N obiettivi in modo non reversibile e, solo con il consenso, ripete
la richiesta con `confirmDataLoss: true`; con Annulla (o chiudendo l'avviso) la casella torna attiva. Con gli obiettivi
disabilitati la voce Obiettivi sparisce dal menu e dalla barra in basso.

### Account chiusi e categorie archiviate
Un account chiuso (`closedAt`) o una categoria archiviata (`archived`) non si propongono nei form di movimenti,
trasferimenti, ricorrenze e obiettivi né nella barra delle operazioni in blocco: `registry.usableAccounts(currentId)` e
`usableCategoriesByType(type, currentId)` li escludono, tranne il valore già usato dall'elemento in modifica, che si può
salvare senza cambiarlo (il backend accetta lo stesso account/categoria). Filtri, tabelle e tabella per account delle
statistiche li mostrano sempre. La chiusura toglie l'account dai preferiti. Nel grafico dei saldi la linea si ferma
alla chiusura (dato del backend).

### Trasferimenti
`TransfersView` apre `TransferFormDialog`; il form (`transfer/transferForm.ts`) parte da oggi con l'account preferito
come origine ed è completo solo con due account diversi e un importo positivo. Al salvataggio la tabella si ricarica
dalla prima pagina. I trasferimenti non hanno categoria (modello B: contano solo nelle uscite nette per account).

### Statistiche
`StatsPanel` parte dal mese corrente. Il periodo (`composables/period.ts`) dà l'intervallo dei grafici e lo span di
default (`granularityOf`): giorni per mese e 30 giorni, settimane per 90 giorni, mesi per anno e "tutto". Ogni grafico
temporale (Entrate e uscite, Uscite per categoria nel tempo, Saldo per account) ha un menu con lo span
(giornaliero/settimanale/mensile/annuale): le voci dipendono dal periodo (`granularityOptions`: mese e 30 gg →
giornaliero, settimanale; 90 gg → giornaliero, settimanale, mensile; anno → settimanale, mensile; tutto →
settimanale, mensile, annuale). Cambiare lo span ricarica solo quel grafico; al cambio di periodo ogni grafico tiene
il suo span se è ancora offerto, altrimenti torna al default.
Per ogni cambio di periodo si chiamano in parallelo `stats/summary` (riquadri, categorie, tabella), `balances` alla
fine del periodo, `stats/trend`, `stats/trend?groupBy=CATEGORY` (`statsApi.categoryTrend`, con `stats/trend` allo
stesso span per avere tutti i periodi, riusato se lo span coincide con quello di Entrate e uscite) e
`stats/balance-trend`, ognuno con lo span del suo grafico. Con "tutto" il riepilogo non ha date e i grafici partono
dalla data del primo movimento (`statsApi.firstDate`: prima entry in ordine di data) fino a oggi.
I risultati di un periodo si assegnano insieme, ognuno con lo span con cui è stato chiesto: i grafici cambiano una
sola volta per cambio di periodo o di span e mai con lo span nuovo sui dati vecchi; una risposta arrivata dopo quella
di una scelta più recente (periodo o span dello stesso grafico) viene scartata. Le opzioni dei grafici sono `computed` stabili: il componente
`Chart` di PrimeVue (prima della migrazione a vue-chartjs) ricreava il grafico a ogni nuovo oggetto `options` o `data`, e un oggetto nuovo a ogni render lo
faceva sfarfallare (FE-20).

I grafici usano Chart.js tramite vue-chartjs, nei wrapper `stats/BarChart.vue`, `stats/LineChart.vue` e `stats/PieChart.vue` (registrano
in `chartSetup.ts` solo le parti di Chart.js usate e aggiornano il grafico esistente invece di ricrearlo); i dati si preparano in funzioni pure
(`stats/chartData.ts`). Colori dalla palette categorica di riferimento (`SERIES`, validata per il daltonismo), assegnati
in ordine fisso: entrate = serie 1, uscite = serie 2, saldi = un colore per account nell'ordine delle anagrafiche (al
massimo 8 linee, gli altri account restano nella tabella). Nei grafici compaiono solo gli account con movimenti nel
periodo (`accountsWithMovements`: entrate, uscite o trasferimenti diversi da zero); la tabella li mostra tutti. Legenda solo con più serie, importi in valuta su assi e tooltip.

- **Uscite per categoria** (FE-26): ciambella (`expenseShare`) con le 9 categorie che pesano di più sulle uscite
  del periodo (`PIE_SLICES`), dalla maggiore; le altre sommate in "Altro", sempre ultima e grigia (`OTHER_COLOR`). Il tooltip
  mostra importo e percentuale sul totale. Sostituisce le barre orizzontali, che con molte categorie saltavano metà
  delle etichette.
- **Uscite per categoria nel tempo** (FE-27): barre impilate per periodo (`categoryTrend`), una serie per ognuna delle
  N categorie che pesano di più sull'intero periodo, le altre in "Altro". N si sceglie dal menu del grafico (3, 5,
  10, Tutte; default 5) e resta in `localStorage` (`spesucce.stats.topCategories`, preferenza del solo browser). Il
  backend restituisce solo i periodi con movimenti: le serie seguono tutti i periodi allo span del grafico, gli
  altri valgono zero. Con molte serie il grafico cresce in altezza per far posto alla legenda.
- Oltre l'ottava serie (solo con "Tutte") i colori ripartono dalla palette con tonalità più chiare (`seriesColor`).

### Obiettivi
`GoalsView` mostra a tutti i membri lo stato (`GET /goals/status`) e gli obiettivi (`GET /goals`). Il saldo cumulato
("Situazione totale") è calcolato dal backend su tutta la storia della board e non dipende dal periodo scelto (entry e
trasferimenti anche con data futura, occorrenze delle ricorrenze fino a oggi); `goal/goalStatus.ts` lo traduce in
"Gli altri ti devono X / Devi X / Sei in pari" per il proprio account (il preferito) e "Deve ricevere / Deve dare /
In pari" per gli altri (sotto mezzo centesimo = in pari). Il form (`goal/goalForm.ts`) parte con le uscite divise in
parti uguali tra tutti gli account (6 decimali, l'ultima quota assorbe il resto) ed è completo con un totale di 100%
(tolleranza 0,01, come il backend) e, se non vale sempre, con un intervallo `dal <= al`. Conflitti (due default o
intervalli sovrapposti nello stesso ambito) arrivano dal backend come 409 e compaiono nel dialog.

### Cashflow
Una entry può essere spalmata su N mesi (`cashflowMonths`) dal form del movimento: solo la vista cashflow
(`GET /cashflow`) la divide in quote mensili, statistiche e obiettivi usano l'importo intero. `CashflowPanel` chiede
l'anno intero (`from` = 1/1, `to` = 31/12, quindi include anche le occorrenze future delle ricorrenze) e calcola il
netto progressivo (`cashflow/cashflowData.ts`). Insieme chiede anche `GET /cashflow?groupBy=CATEGORY`
(`cashflowApi.byCategory`) per il grafico **Uscite per categoria**: barre impilate mese per mese
(`cashflowCategoryChart`, che riusa `categoryTrend`) con le N categorie che pesano di più nell'anno e le altre in
"Altro". N è la stessa preferenza del grafico di Andamento (`stats/topCategories.ts`, `useTopCategories`). Le schede di `StatsView` montano il pannello solo quando sono attive;
il grafico del cashflow è senza animazione perché nasce mentre la scheda non è ancora visibile (con l'animazione
Chart.js calcolerebbe le barre senza disegnarle).

### Storico (audit log)
`AuditPanel` legge `GET /audit` pagina per pagina. Il riassunto di ogni riga (`audit/auditFormat.ts`) si ricava
dall'istantanea salvata dal backend: per movimenti e ricorrenze data, importo con segno, categoria, account e
descrizione; per trasferimenti e trasferimenti ricorrenti "origine → destinazione" e importo; per anagrafiche e board il nome; per gli
obiettivi l'ambito; per i membri lo username. I nomi di account e categorie sono quelli attuali delle anagrafiche
("?" se l'elemento è stato eliminato).

### Import / export CSV
L'export passa da `api.fetch` (serve l'header di autenticazione, quindi niente link diretto) e il testo si scarica con
`composables/download.ts` (`<board>-movimenti.csv`, `<board>-trasferimenti.csv`). L'import manda il testo così com'è
(`text/plain`) a `POST /import/entries` o `/import/transfers` (i formati di cosucce e budget-buddy, usati per le
migrazioni, sono stati rimossi: vitalegi/spesucce-be#48): il testo si incolla o si legge da un file. Il backend importa tutto o niente: con un 400 il pannello elenca le righe
errate (`errors`) e conserva il testo per correggerlo; se va a buon fine mostra i conteggi e ricarica le anagrafiche, perché account, categorie e tag mancanti sono
stati creati.

### Uso offline (FE-19)
Senza rete l'app si apre, mostra i dati dell'ultimo aggiornamento in sola lettura e accetta **nuovi movimenti,
trasferimenti e ricorrenze** (anche di trasferimenti), che si inviano al ritorno della rete. Il resto (modifiche, eliminazioni, impostazioni,
statistiche non ancora viste) risponde "Sei offline: quest'operazione richiede la rete".

- **Cache dell'app** (eccezione di spesucce allo stack comune, che non prevede cache nel service worker): `sw.js` è
  generato in build da `build/service-worker.js` con il plugin `build/serviceWorker.ts` (nessuna libreria). Contiene
  l'elenco esatto dei file della build (precache all'installazione) e una versione che cambia a ogni build: il browser
  installa la nuova cache e cancella le vecchie. Navigazione prima dalla rete (si vede sempre l'ultima versione),
  senza rete l'`index.html` salvato; file con hash prima dalla cache; `/api` mai in cache. In sviluppo non c'è service
  worker (`main.ts` lo registra solo in produzione).
- **Dati in sola lettura**: `api.json` passa le GET da `offline/cache.ts` (`cachedGet`), che salva l'ultima risposta di
  ogni URL in localStorage (al massimo 60, le più recenti) e senza rete la restituisce. Gli errori del backend non
  usano la copia.
- **Stato della rete** (`offline/network.ts`): `navigator.onLine`, gli eventi online/offline e l'esito delle chiamate
  (un `TypeError` di `fetch` vale offline, una risposta online).
- **Coda** (`stores/offlineQueue.ts`): operazioni salvate offline, in ordine, persistite in localStorage. I form nuovi
  passano da `offline/createOrQueue.ts`: senza rete accodano senza tentare il backend, se la rete cade durante l'invio
  accodano lo stesso, un rifiuto del backend arriva al form come sempre. Le rate del "Totale a rate" offline vanno in
  coda come movimenti singoli.
- **Invio** (`offline/useOfflineSync.ts`, in `App`): con rete e sessione la coda si invia in ordine (all'avvio, al
  ritorno della rete, dopo il login). Un'operazione **rifiutata** (es. account chiuso nel frattempo) resta in coda con il
  motivo; un nuovo errore di rete ferma l'invio lasciando tutto com'era. Avvisi con il numero di operazioni inviate e
  rifiutate; gli elenchi si ricaricano (`lastSyncAt`).
- **Pannello della coda** (`components/offline/OfflineQueuePanel.vue`) in Movimenti, Trasferimenti e Ricorrenze:
  operazioni della board corrente da inviare o rifiutate, con **Correggi** (riapre il form sull'operazione: con rete
  la crea e la toglie dalla coda, senza rete la aggiorna) e **Scarta** (con conferma). "Invia ora" con rete e sessione.
- **Banner** (`components/offline/OfflineBanner.vue`): "Sei offline" con il numero di operazioni da inviare; con la rete
  ma senza sessione chiede di accedere per inviarle.
- **Sessione offline** (`stores/session.ts`): i token stanno solo in memoria, quindi riaprendo l'app senza rete la
  sessione non si rinnova. Se sul dispositivo c'è stato un accesso (utente ricordato in `spesucce.offline.user`), senza
  rete l'app entra in **modalità offline** di quell'utente: la guard del router (`installAuthGuard`) riceve
  `session.canUse` come `isAuthenticated`. Al ritorno della rete si rinnova la sessione dal cookie di refresh; se non
  si può, il banner chiede il login e la coda resta.
- **Dati per utente e logout**: cache e coda stanno sotto `spesucce.offline.<sub>.*`; un altro utente sullo stesso
  dispositivo non vede i dati del precedente. Il logout cancella tutto, chiedendo conferma se ci sono operazioni non
  inviate (andrebbero perse).

### Mobile (Safari e Chrome su iOS)
L'app è pensata anche per l'uso da telefono e come PWA installata (`viewport-fit=cover`, `apple-mobile-web-app-*`).
Le regole globali sono in `assets/main.css`, la soglia è 768px:
- navigazione: sezioni nella barra in basso (`BottomNav`), barra in alto fissa con margine per la safe area;
- la barra in alto non supera mai la larghezza dello schermo (se la supera, Safari rimpicciolisce tutta la pagina): il
  `BoardSwitcher` si stringe e tronca il nome, le icone restano fisse; sotto i 360px il titolo "Spesucce" sparisce;
  tra 769 e 1279px le sezioni mostrano solo l'icona (etichetta nel `title` e per i lettori di schermo);
- il pulsante principale delle pagine ("Nuovo" in Movimenti, Trasferimenti e Ricorrenze, classe `fab-mobile`) diventa
  un pulsante flottante sopra la barra in basso; il contenuto ha un margine inferiore per non finirci sotto;
- tabelle di movimenti, trasferimenti e ricorrenze: su mobile le colonne (`desktop-col`) lasciano il posto a una riga
  compatta (`mobile-col`: descrizione e importo, sotto data · categoria · account); `MOBILE_TABLE_UI` in
  `common/table.ts` toglie `whitespace-nowrap` e riduce i margini delle celle, così la riga compatta sta nello
  schermo invece di allargare la tabella; le altre tabelle scorrono in
  orizzontale dentro un contenitore, mai la pagina;
- ordinamento dei movimenti su mobile (FE-22): le intestazioni delle colonne sono nascoste, quindi sopra la tabella
  c'è "Ordina per" (Data, Importo, Descrizione, Tag) con un pulsante a sola icona per la direzione (crescente/decrescente, nome accessibile nell'`aria-label`). Usa lo stesso stato della
  tabella (`sort`/`dir` del backend): cambiando campo la direzione resta, senza scelta mostra data decrescente, e
  l'ordine scelto dalle intestazioni su desktop si riflette nel controllo;
- con puntatore touch i campi hanno testo a 16px (sotto, Safari ingrandisce la pagina al focus) e i pulsanti solo
  icona sono almeno 44×44px; `touch-action: manipulation` toglie il ritardo del doppio tocco;
- dialog alti al massimo lo schermo dinamico (`100dvh`) meno le safe area, con scorrimento interno;
- selettore di periodo a tutta larghezza senza a capo, riquadri delle statistiche su una riga.

### Operazioni in blocco
Le righe della tabella si selezionano con le checkbox (anche "tutte" della pagina). Con almeno una riga selezionata
compare una barra con: sposta su un altro account, cambia categoria, aggiungi/togli tag (un solo `bulk-update` con
`addTagIds`/`removeTagIds`, gli altri tag restano; lo stesso tag in entrambe le liste non è applicabile:
`entry/bulkChange.ts`), imposta la descrizione (con conferma, vuota = cancella le descrizioni), elimina (con
conferma). Le chiamate
`bulk-update` / `bulk-delete` sono atomiche lato server: se riescono la selezione si azzera e la pagina si ricarica,
se falliscono l'errore compare sopra la tabella e la selezione resta. La selezione sopravvive al cambio pagina solo
per le righe ancora visibili.

### Occorrenze delle ricorrenze
Il backend restituisce in `/entries` anche le occorrenze calcolate delle ricorrenze (`id` null, `recurrenceId`). Nella
tabella non sono selezionabili né eliminabili e il click non apre il form della entry; la chiave di riga è
`rowKey()` (id della entry, oppure ricorrenza + data). Il click su un'occorrenza emette `editOccurrence(recurrenceId,
date)`: `EntriesView` carica la ricorrenza e apre `RecurrenceFormDialog` con la data dell'occorrenza.

### Ricorrenze
Ricorrenze è una sezione dell'app come Movimenti (FE-25): "Nuova" crea una serie, il click su una riga la apre in
modifica; in Movimenti restano le occorrenze già applicate e il click su una di loro apre la sua ricorrenza. Il form
(`recurrence/recurrenceForm.ts`) parte da un'uscita mensile da oggi, senza fine, sull'account preferito; è completo
con account, categoria, importo positivo e fine non precedente all'inizio. Aperta da un'occorrenza, modifica ed
eliminazione mandano `scope=ALL|FUTURE&from=<data occorrenza>`: con "dal … in poi" il backend chiude la serie il giorno
prima e ne crea una nuova da quella data (il campo "Dal" è disabilitato). Dall'elenco si modifica sempre tutta la
serie.

### Trasferimenti ricorrenti
Si creano da Ricorrenze con il selettore "Trasferimento" del dialog e si elencano in una tabella a parte sotto le
ricorrenze dei movimenti (`/transfer-recurrences`, `api/transferRecurrences.ts`). Il form
(`recurrence/transferRecurrenceForm.ts`) parte da un trasferimento mensile da oggi, senza fine, in uscita dall'account
preferito; è completo con due account diversi, importo positivo e fine non precedente all'inizio. Le occorrenze
arrivano da `/transfers` con `id` null e `recurrenceId`: in `TransfersTable` non si eliminano e il click emette
`editOccurrence(recurrenceId, date)`, con cui `TransfersView` apre il dialog sulla serie e sulla data, con la stessa
scelta "Tutte le occorrenze" / "Dal <data> in poi". Il tipo `SavedTransfer` (`transfer/transferForm.ts`) distingue i
trasferimenti reali, gli unici che `TransferFormDialog` modifica. Offline una nuova serie va in coda con il tipo
`transferRecurrence`.

**Totale a rate.** Nel dialog di una nuova ricorrenza la modalità "Totale a rate" chiede importo totale, numero di
rate (2–120), data della prima rata e frequenza, e mostra l'anteprima delle rate. Al salvataggio **non** nasce una
ricorrenza: si creano N movimenti normali, uno per rata, modificabili singolarmente (`recurrence/installments.ts`):
- importi al centesimo, tutti uguali tranne la prima rata che prende il resto (100 € in 3 rate = 33,34 + 33,33 +
  33,33); la somma è sempre il totale e ogni rata vale almeno 1 centesimo;
- date come le occorrenze delle ricorrenze: ogni 7 giorni, oppure ogni mese lo stesso giorno ridotto alla lunghezza
  del mese (31/01 → 28/02 → 31/03);
- account, categoria, descrizione e tag uguali per tutte le rate;
- i movimenti si creano uno dopo l'altro: se uno fallisce, quelli già creati vengono eliminati (`bulk-delete`) e
  compare l'errore, così non resta un piano a metà.

### Formattazione
`composables/format.ts`: importi (il backend li conserva con 6 decimali, la UI li mostra e li inserisce con 2) nella valuta della board con separatore delle migliaia sempre presente
("1.500,00 €"), date `dd/mm/yyyy`, conversione `Date` → `yyyy-mm-dd` senza effetti del fuso orario.

## Configurazione

Dominio e client id di Cognito arrivano da `GET /api/auth/config` (servizio condiviso `auth`, `stores/authConfig.ts`, copia in
localStorage). Opzionali in `.env.local` (vedi `.env.example`): `VITE_COGNITO_DOMAIN` e `VITE_COGNITO_CLIENT_ID` (hanno la
precedenza), `VITE_REDIRECT_URI` e, solo nella sandbox di Claude, `VITE_SANDBOX_USER`. In sviluppo il proxy Vite inoltra
`/api/auth` a un `auth` locale (porta 8081, profilo per l'host `localhost`).

I pacchetti `@vitalegi/*` arrivano da GitHub Packages: `.npmrc` versionato con il solo registry; il token (classic,
`read:packages`) sta nella configurazione utente (`~/.npmrc` sul PC, `actions/setup-node` con `registry-url` nella
CI, che usa il `GITHUB_TOKEN` con `packages: read`).
