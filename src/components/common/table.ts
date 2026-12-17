/** Evento di cambio pagina delle tabelle (TablePager): stessa forma di quello di PrimeVue. */
export interface PageEvent {
  /** indice della prima riga della pagina */
  first: number
  rows: number
}

/**
 * Classi di UTable per le tabelle con la riga compatta su mobile (`mobile-col`): sotto i 769 px le celle vanno a capo
 * e hanno margini ridotti, cosi' la riga compatta usa la larghezza dello schermo invece di allargare la tabella
 * (Nuxt UI mette `whitespace-nowrap` e `p-4` su ogni cella).
 */
export const MOBILE_TABLE_UI = {
  th: 'max-[769px]:px-2',
  td: 'max-[769px]:px-2 max-[769px]:whitespace-normal',
}
