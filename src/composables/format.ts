/**
 * Importo formattato nella valuta della board, es. "1.500,00 €".
 * `useGrouping: 'always'` forza il separatore delle migliaia anche con 4 cifre (l'italiano di default non lo mette).
 */
export function formatMoney(amount: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency,
    useGrouping: 'always',
  }).format(amount)
}

/** Data ISO (yyyy-mm-dd) in formato italiano. */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

/** Data locale in formato ISO yyyy-mm-dd (senza conversioni di fuso). */
export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
