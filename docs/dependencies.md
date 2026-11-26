# Aggiornamento delle dipendenze

Script: `scripts/bump-deps.mjs` (Node 22+, nessuna libreria esterna; usa `pnpm`).

```bash
node scripts/bump-deps.mjs                     # report: nessuna modifica
node scripts/bump-deps.mjs --apply             # applica patch/minor verificati
node scripts/bump-deps.mjs --apply --report node_modules/.bump-deps/report.md
```

## Come decide

1. Per ogni dipendenza diretta di `package.json` con una versione semplice (`^x.y.z`, `~x.y.z`, `x.y.z`) confronta la
   versione installata con le versioni pubblicate sul registry npm.
2. Considera solo versioni **stabili** (niente pre-release: alpha, beta, rc, next, dev, …).
3. **Patch/minor** = versione più recente nella stessa major (per le librerie `0.x`: nella stessa `0.minor`).
   **Major** = versione più recente di una major successiva: solo riportata, mai applicata. La nuova specifica
   mantiene l'operatore originale (`~1.73.0` → `~1.95.0`).
4. Con `--apply`:
   - legge le vulnerabilità **HIGH/CRITICAL** con `pnpm audit` prima degli aggiornamenti;
   - applica tutti i patch/minor diretti, aggiorna le dipendenze **indirette** entro i range (`pnpm update`) ed
     esegue gli stessi controlli della CI (oxlint, eslint, prettier, vitest, build con type-check) e di nuovo
     `pnpm audit`: si accetta se tutto passa e non compaiono vulnerabilità HIGH/CRITICAL nuove;
   - se l'insieme fallisce, riprova le dirette **una per volta** (ciascuna sopra quelle già accettate), poi le
     indirette da sole;
   - lascia `package.json` e `pnpm-lock.yaml` con i soli aggiornamenti accettati.
5. Stampa (e con `--report` salva) un riepilogo Markdown: applicati, scartati con il motivo, major disponibili.

Log in `node_modules/.bump-deps/`. Lo script non fa commit né push e non apre issue: lo fa chi lo usa (vedi
l'attività pianificata in [CONTEXT.md](CONTEXT.md)).

## Test

La logica pura (versioni, specifiche di `package.json`, risultati di `pnpm audit`) è in `scripts/lib/` con i test in
`scripts/__tests__/`, eseguiti anche dalla CI:

```bash
node --test scripts/__tests__/*.test.mjs
```

`scripts/lib/versions.mjs` è identico nel backend: una modifica va fatta in entrambi i repository.
