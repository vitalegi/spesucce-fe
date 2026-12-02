<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { transfersApi } from '@/api/transfers'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import {
  emptyTransferForm,
  formFromTransfer,
  isComplete,
  toRequest,
  type TransferForm,
} from './transferForm'
import type { Transfer } from '@/types/api'

const props = defineProps<{ visible: boolean; transfer: Transfer | null }>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [transfer: Transfer] }>()

const boards = useBoardsStore()
const registry = useRegistryStore()

const form = ref<TransferForm>(initialForm())
const saving = ref(false)
const error = ref<string | null>(null)

function initialForm(): TransferForm {
  return props.transfer
    ? formFromTransfer(props.transfer)
    : emptyTransferForm(registry.favouriteAccountId)
}

watch(
  () => [props.visible, props.transfer] as const,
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
const fromOptions = computed(() => registry.usableAccounts(props.transfer?.fromAccountId ?? null))
const toOptions = computed(() => registry.usableAccounts(props.transfer?.toAccountId ?? null))
const title = computed(() => (props.transfer ? 'Modifica trasferimento' : 'Nuovo trasferimento'))

async function save() {
  if (!isComplete(form.value) || boards.currentBoardId === null) return
  saving.value = true
  error.value = null
  try {
    const request = toRequest(form.value)
    const saved = props.transfer
      ? await transfersApi.update(boards.currentBoardId, props.transfer.id, request)
      : await transfersApi.create(boards.currentBoardId, request)
    emit('saved', saved)
    emit('update:visible', false)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

defineExpose({ form, save, fromOptions, toOptions })
</script>

<template>
  <Dialog
    :visible="visible"
    :header="title"
    modal
    :style="{ width: '32rem' }"
    :breakpoints="{ '575px': '95vw' }"
    data-testid="transfer-dialog"
    @update:visible="(v: boolean) => emit('update:visible', v)"
  >
    <form class="transfer-form" @submit.prevent="save">
      <label>
        Data
        <DatePicker v-model="form.date" date-format="dd/mm/yy" show-icon fluid />
      </label>
      <label>
        Da
        <Select
          v-model="form.fromAccountId"
          :options="fromOptions"
          option-label="name"
          option-value="id"
          placeholder="Account di origine"
          fluid
        />
      </label>
      <label>
        A
        <Select
          v-model="form.toAccountId"
          :options="toOptions"
          option-label="name"
          option-value="id"
          placeholder="Account di destinazione"
          fluid
        />
      </label>
      <Message v-if="sameAccount" severity="warn" size="small"
        >Origine e destinazione devono essere diverse</Message
      >
      <label>
        Importo
        <InputNumber
          v-model="form.amount"
          mode="currency"
          :currency="boards.currentBoard?.currency ?? 'EUR'"
          locale="it-IT"
          :min="0"
          fluid
        />
      </label>
      <label>
        Descrizione
        <InputText v-model="form.description" maxlength="500" fluid />
      </label>
      <Message v-if="error" severity="error">{{ error }}</Message>
      <div class="actions">
        <Button label="Annulla" severity="secondary" text @click="emit('update:visible', false)" />
        <Button
          type="submit"
          label="Salva"
          icon="pi pi-check"
          :loading="saving"
          :disabled="!complete"
          data-testid="transfer-save"
        />
      </div>
    </form>
  </Dialog>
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
