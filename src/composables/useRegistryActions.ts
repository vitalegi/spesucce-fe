import { ref } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { errorMessage } from './errors'

/** Esecuzione di azioni sulle anagrafiche con messaggio d'errore e conferma per le cancellazioni. */
export function useRegistryActions() {
  const confirm = useConfirm()
  const error = ref<string | null>(null)

  async function run(action: () => Promise<void>): Promise<boolean> {
    error.value = null
    try {
      await action()
      return true
    } catch (e) {
      error.value = errorMessage(e)
      return false
    }
  }

  function confirmDelete(what: string, action: () => Promise<void>) {
    confirm.require({
      header: `Eliminare ${what}?`,
      message: "L'operazione non si può annullare.",
      rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
      acceptProps: { label: 'Elimina', severity: 'danger' },
      accept: () => void run(action),
    })
  }

  return { error, run, confirmDelete }
}
