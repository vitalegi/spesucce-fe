<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import AppMessage from '@/components/common/AppMessage.vue'
import BoardColorPicker from './BoardColorPicker.vue'
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from '@/composables/confirm'
import { boardsApi } from '@/api/boards'
import { ApiError } from '@vitalegi/api-client'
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
    toast.add({ color: 'success', title: 'Board aggiornata', duration: 2500 })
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
    confirm.require({
      header: 'Disabilitare gli obiettivi?',
      message: `Verranno eliminati ${count} obiettivi. L'operazione non è reversibile.`,
      acceptLabel: 'Disabilita ed elimina',
      danger: true,
      accept: () => void confirmGoalsOff(),
      // Annulla, Esc o chiusura del dialog: la casella torna attiva
      reject: () => (goalsEnabled.value = true),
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
    acceptLabel: 'Cancella',
    danger: true,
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
        <UInput v-model="name" :disabled="!store.isOwner" maxlength="100" />
      </label>
      <label>
        Valuta
        <USelect v-model="currency" :items="CURRENCIES" :disabled="!store.isOwner" class="w-24" />
      </label>
      <UButton
        v-if="store.isOwner"
        type="submit"
        label="Salva"
        :loading="saving"
        :disabled="!name.trim()"
      />
    </form>
    <BoardColorPicker :board-id="props.boardId" />
    <fieldset class="features">
      <legend>Funzionalità</legend>
      <span class="meta">Movimenti, ricorrenze e trasferimenti: sempre attivi</span>
      <UCheckbox
        :model-value="goalsEnabled"
        label="Obiettivi (ripartizione delle uscite tra gli account)"
        :disabled="!store.isOwner"
        data-testid="feature-goals"
        @update:model-value="(v: boolean | 'indeterminate') => setGoals(v === true)"
      />
    </fieldset>
    <AppMessage v-if="!store.isOwner" severity="info"
      >Solo l'owner può modificare la board.</AppMessage
    >
    <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>

    <div v-if="store.isOwner" class="danger-zone">
      <UButton
        label="Cancella board"
        icon="i-lucide-trash-2"
        color="error"
        variant="outline"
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
  color: var(--ui-text-muted);
}

.danger-zone {
  margin-top: 2rem;
}
</style>
