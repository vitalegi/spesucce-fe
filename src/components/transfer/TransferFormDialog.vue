<script setup lang="ts">
import { toOptions } from '@/composables/options'
import DateField from '@/components/common/DateField.vue'
import DecimalInput from '@/components/common/DecimalInput.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, ref, watch } from 'vue'
import { transfersApi } from '@/api/transfers'
import { createOrQueue } from '@/offline/createOrQueue'
import type { QueuedOperation } from '@/stores/offlineQueue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import {
  emptyTransferForm,
  formFromTransfer,
  isComplete,
  toRequest,
  type TransferForm,
  type SavedTransfer,
} from './transferForm'
import type { Transfer } from '@/types/api'

const props = defineProps<{
  visible: boolean
  transfer: SavedTransfer | null
  /** trasferimento in coda offline da correggere (FE-19) */
  queued?: QueuedOperation<'transfer'> | null
}>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  saved: [transfer: Transfer]
  /** salvato nella coda offline: si invia al ritorno della rete */
  queued: []
}>()

const boards = useBoardsStore()
const registry = useRegistryStore()

const form = ref<TransferForm>(initialForm())
const saving = ref(false)
const error = ref<string | null>(null)

function initialForm(): TransferForm {
  if (props.transfer) return formFromTransfer(props.transfer)
  if (props.queued) return formFromTransfer(props.queued.request)
  return emptyTransferForm(registry.favouriteAccountId)
}

watch(
  () => [props.visible, props.transfer, props.queued] as const,
  ([visible]) => {
    if (visible) {
      form.value = initialForm()
      error.value = null
    }
  },
)

const complete = computed(() => isComplete(form.value))
const sameAccount = computed(
  () => form.value.fromAccountId !== null && form.value.fromAccountId === form.value.toAccountId,
)
// un account chiuso resta proponibile solo se e' gia' usato dal trasferimento in modifica
const fromAccounts = computed(() => registry.usableAccounts(props.transfer?.fromAccountId ?? null))
const toAccounts = computed(() => registry.usableAccounts(props.transfer?.toAccountId ?? null))
const title = computed(() => (props.transfer ? 'Modifica trasferimento' : 'Nuovo trasferimento'))

async function save() {
  if (!isComplete(form.value) || boards.currentBoardId === null) return
  saving.value = true
  error.value = null
  try {
    const boardId = boards.currentBoardId
    const request = toRequest(form.value)
    if (props.transfer) {
      emit('saved', await transfersApi.update(boardId, props.transfer.id, request))
    } else {
      // nuovo trasferimento: senza rete va nella coda offline (FE-19)
      let saved: Transfer | null = null
      const outcome = await createOrQueue(
        'transfer',
        boardId,
        request,
        async () => (saved = await transfersApi.create(boardId, request)),
        props.queued?.id,
      )
      if (outcome === 'queued') emit('queued')
      else if (saved) emit('saved', saved)
    }
    emit('update:visible', false)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

defineExpose({ form, save, fromAccounts, toAccounts })
</script>

<template>
  <UModal
    :open="visible"
    :title="title"
    data-testid="transfer-dialog"
    @update:open="(v: boolean) => emit('update:visible', v)"
  >
    <template #body>
      <form class="transfer-form" @submit.prevent="save">
        <label>
          Data
          <DateField v-model="form.date" />
        </label>
        <label>
          Da
          <USelect
            :model-value="form.fromAccountId ?? undefined"
            @update:model-value="(v: number | null | undefined) => (form.fromAccountId = v ?? null)"
            :items="toOptions(fromAccounts)"
            label-key="name"
            value-key="id"
            placeholder="Account di origine"
            class="w-full"
          />
        </label>
        <label>
          A
          <USelect
            :model-value="form.toAccountId ?? undefined"
            @update:model-value="(v: number | null | undefined) => (form.toAccountId = v ?? null)"
            :items="toOptions(toAccounts)"
            label-key="name"
            value-key="id"
            placeholder="Account di destinazione"
            class="w-full"
          />
        </label>
        <AppMessage v-if="sameAccount" severity="warn"
          >Origine e destinazione devono essere diverse</AppMessage
        >
        <label>
          Importo
          <DecimalInput v-model="form.amount" :min="0" />
        </label>
        <label>
          Descrizione
          <UInput v-model="form.description" maxlength="500" class="w-full" />
        </label>
        <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
        <div class="actions">
          <UButton
            label="Annulla"
            color="neutral"
            variant="ghost"
            @click="emit('update:visible', false)"
          />
          <UButton
            type="submit"
            label="Salva"
            icon="i-lucide-check"
            :loading="saving"
            :disabled="!complete"
            data-testid="transfer-save"
          />
        </div>
      </form>
    </template>
  </UModal>
</template>

<style scoped>
.transfer-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.transfer-form label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
