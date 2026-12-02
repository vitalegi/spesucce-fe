<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Message from 'primevue/message'
import Checkbox from 'primevue/checkbox'
import { boardsApi } from '@/api/boards'
import { ApiError } from '@/apiClient'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'
import { CURRENCIES } from '@/constants'

const props = defineProps<{ boardId: number }>()

const store = useBoardsStore()
const router = useRouter()
const confirm = useConfirm()
const toast = useToast()

const name = ref('')
const currency = ref('EUR')
const error = ref<string | null>(null)
const saving = ref(false)
const goalsEnabled = ref(true)

watch(
  () => store.currentBoard,
  (board) => {
    if (board) {
      name.value = board.name
      currency.value = board.currency
      goalsEnabled.value = board.features?.goals !== false
    }
  },
  { immediate: true },
)

async function save() {
  saving.value = true
  error.value = null
  try {
    store.upsert(
      await boardsApi.update(props.boardId, { name: name.value.trim(), currency: currency.value }),
    )
    toast.add({ severity: 'success', summary: 'Board aggiornata', life: 2500 })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

/** Quanti dati verrebbero cancellati, dal 409 del backend ({goals: n}); null se il 409 e' di altro tipo. */
function dataToDelete(error: unknown): number | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  const body = error.body as { goals?: unknown } | null
  return typeof body?.goals === 'number' ? body.goals : null
}

async function updateGoals(enabled: boolean, confirmDataLoss: boolean) {
  const request = confirmDataLoss ? { goals: enabled, confirmDataLoss } : { goals: enabled }
  store.upsert(await boardsApi.updateFeatures(props.boardId, request))
}

/**
 * Abilita/disabilita gli obiettivi. Se disabilitarli cancellerebbe dati, il backend risponde 409 con il conteggio:
 * si avvisa che l'operazione non e' reversibile e si procede solo con il consenso.
 */
async function setGoals(enabled: boolean) {
  error.value = null
  goalsEnabled.value = enabled
  try {
    await updateGoals(enabled, false)
  } catch (e) {
    const count = dataToDelete(e)
    if (count === null) {
      goalsEnabled.value = !enabled
      error.value = errorMessage(e)
      return
    }
    let accepted = false
    confirm.require({
      header: 'Disabilitare gli obiettivi?',
      message: `Verranno eliminati ${count} obiettivi. L'operazione non è reversibile.`,
      icon: 'pi pi-exclamation-triangle',
      rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
      acceptProps: { label: 'Disabilita ed elimina', severity: 'danger' },
      accept: () => {
        accepted = true
        void confirmGoalsOff()
      },
      reject: () => (goalsEnabled.value = true),
      // chiusura con Esc o con la X: come Annulla
      onHide: () => {
        if (!accepted) goalsEnabled.value = true
      },
    })
  }
}

async function confirmGoalsOff() {
  try {
    await updateGoals(false, true)
  } catch (e) {
    goalsEnabled.value = true
    error.value = errorMessage(e)
  }
}

defineExpose({ setGoals, goalsEnabled })

function askDelete() {
  confirm.require({
    header: 'Cancellare la board?',
    message:
      'La board sparirà per tutti i membri e verrà eliminata definitivamente dopo 30 giorni.',
    icon: 'pi pi-exclamation-triangle',
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Cancella', severity: 'danger' },
    accept: () => void remove(),
  })
}

async function remove() {
  try {
    await boardsApi.remove(props.boardId)
    store.removeLocal(props.boardId)
    await router.push({ name: 'boards' })
  } catch (e) {
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <div class="panel" data-testid="board-general">
    <form class="form" @submit.prevent="save">
      <label>
        Nome
        <InputText v-model="name" :disabled="!store.isOwner" maxlength="100" />
      </label>
      <label>
        Valuta
        <Select v-model="currency" :options="CURRENCIES" :disabled="!store.isOwner" />
      </label>
      <Button
        v-if="store.isOwner"
        type="submit"
        label="Salva"
        :loading="saving"
        :disabled="!name.trim()"
      />
    </form>
    <fieldset class="features">
      <legend>Funzionalità</legend>
      <span class="meta">Movimenti, ricorrenze e trasferimenti: sempre attivi</span>
      <label data-testid="feature-goals">
        <Checkbox
          :model-value="goalsEnabled"
          binary
          input-id="board-goals"
          :disabled="!store.isOwner"
          @update:model-value="(v: boolean) => setGoals(v)"
        />
        Obiettivi (ripartizione delle uscite tra gli account)
      </label>
    </fieldset>
    <Message v-if="!store.isOwner" severity="info">Solo l'owner può modificare la board.</Message>
    <Message v-if="error" severity="error">{{ error }}</Message>

    <div v-if="store.isOwner" class="danger-zone">
      <Button
        label="Cancella board"
        icon="pi pi-trash"
        severity="danger"
        outlined
        @click="askDelete"
      />
    </div>
  </div>
</template>

<style scoped>
.form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
}

.form label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.features {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin: 1.5rem 0 0;
  padding: 0;
  border: none;
}

.features label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.meta {
  color: var(--p-text-muted-color);
}

.danger-zone {
  margin-top: 2rem;
}
</style>
