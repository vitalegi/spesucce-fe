import { formatMoney } from '@/composables/format'

/** Sotto mezzo centesimo l'account e' in pari. */
const EVEN = 0.005

/**
 * Saldo cumulato rispetto agli obiettivi, come in cosucce: per il proprio account (il preferito) in seconda persona,
 * per gli altri in terza.
 */
export function balanceMessage(difference: number, own: boolean, currency: string): string {
  if (Math.abs(difference) < EVEN) return own ? 'Sei in pari' : 'In pari'
  const amount = formatMoney(Math.abs(difference), currency)
  if (difference > 0) return own ? `Gli altri ti devono ${amount}` : `Deve ricevere ${amount}`
  return own ? `Devi ${amount}` : `Deve dare ${amount}`
}
