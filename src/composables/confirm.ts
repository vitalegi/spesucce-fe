import { shallowRef } from 'vue'

/** Richiesta di conferma mostrata da `ConfirmDialog` (montato una sola volta in App). */
export interface ConfirmOptions {
  header: string
  message: string
  /** default "Conferma" */
  acceptLabel?: string
  /** pulsante di conferma rosso (azioni distruttive) */
  danger?: boolean
  accept: () => void
  /** "Annulla", Esc o chiusura del dialog */
  reject?: () => void
}

const pending = shallowRef<ConfirmOptions | null>(null)

/** Stato condiviso del dialog di conferma (letto da ConfirmDialog). */
export function confirmState() {
  return pending
}

/** Chiede conferma all'utente: `accept` parte solo con il consenso esplicito. */
export function useConfirm() {
  return {
    require(options: ConfirmOptions) {
      pending.value = options
    },
  }
}

/** Chiude il dialog eseguendo la scelta. */
export function resolveConfirm(accepted: boolean) {
  const options = pending.value
  pending.value = null
  if (!options) return
  if (accepted) options.accept()
  else options.reject?.()
}
