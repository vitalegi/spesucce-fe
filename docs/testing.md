# Test

- **Runner**: Vitest + jsdom + `@vue/test-utils` (`pnpm exec vitest run`).
- **Posizione**: cartelle `__tests__/` accanto al codice testato.
- **Struttura**: blocchi annidati `describe('given …')` → `describe('when …')` → `it('then …')`.
- **TDD**: il test si scrive prima del codice e si verifica che fallisca.

## Helper (`src/test/`)

| File | Uso |
|---|---|
| `setup.ts` | polyfill di API del browser assenti in jsdom (es. `matchMedia`, usato da PrimeVue) |
| `http.ts` | `stubFetch()` mock tipizzato di `fetch`, `fakeResponse(status, body)`, `callsTo(mock, url)` |
| `mount.ts` | `mountWithApp(component, { pinia, router?, props?, stubs? })`: monta con PrimeVue, ToastService, ConfirmationService; `stubs` sostituisce componenti figli (es. `{ Chart: true }`: in jsdom non c'è un canvas) |

## Pratiche

- I client `api/*` si sostituiscono con `vi.mock('@/api/…')` e mock tipizzati (`vi.fn<…>()`): la regola oxlint
  `require-mock-type-parameters` lo richiede.
- Lo stato degli store si prepara direttamente (`useBoardsStore().boards = […]`) dopo `setActivePinia`.
- I componenti espongono con `defineExpose` le azioni da invocare nei test quando simulare l'interazione con i
  widget PrimeVue sarebbe fragile (es. `save`, `addAccount`, `reload`).
- La logica pura (form, query della tabella, formattazione) ha test dedicati senza montare componenti.
- Le date "di oggi" si fissano con `vi.useFakeTimers({ toFake: ['Date'] })` e `vi.setSystemTime(...)` (solo `Date`, così
  le promesse e `flushPromises` continuano a funzionare).
