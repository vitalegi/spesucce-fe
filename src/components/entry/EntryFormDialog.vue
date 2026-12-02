<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import SelectButton from 'primevue/selectbutton'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import MultiSelect from 'primevue/multiselect'
import Message from 'primevue/message'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import {
  emptyForm,
  formFromEntry,
  isComplete,
  toRequest,
  withType,
  type EntryForm,
} from './entryForm'
import type { CategoryType, Entry } from '@/types/api'

const props = defineProps<{ visible: boolean; entry: Entry | null }>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [entry: Entry] }>()

const boards = useBoardsStore()
const registry = useRegistryStore()

const TYPES: { label: string; value: CategoryType }[] = [
  { label: 'Uscita', value: 'EXPENSE' },
  { label: 'Entrata', value: 'INCOME' },
]

const form = ref<EntryForm>(initialForm())
const saving = ref(false)
const error = ref<string | null>(null)

function initialForm(): EntryForm {
  return props.entry ? formFromEntry(props.entry) : emptyForm(registry.favouriteAccountId)
}

// Ogni apertura riparte dal movimento indicato o da un form nuovo
watch(
  () => [props.visible, props.entry] as const,
  ([visible]) => {
    if (visible) {
      form.value = initialForm()
      error.value = null
    }
  },
)

// account chiusi e categorie archiviate restano proponibili solo se sono quelli del movimento in modifica
const accountOptions = computed(() => registry.usableAccounts(props.entry?.accountId ?? null))
const categories = computed(() =>
  registry.usableCategoriesByType(form.value.type, props.entry?.categoryId ?? null),
)
const complete = computed(() => isComplete(form.value))
const title = computed(() => (props.entry ? 'Modifica movimento' : 'Nuovo movimento'))

function changeType(type: CategoryType | null) {
  if (type) form.value = withType(form.value, type, registry.categories)
}

async function save() {
  if (!isComplete(form.value) || boards.currentBoardId === null) return
  saving.value = true
  error.value = null
  try {
    const request = toRequest(form.value)
    const saved =
      props.entry?.id != null
        ? await entriesApi.update(boards.currentBoardId, props.entry.id, request)
        : await entriesApi.create(boards.currentBoardId, request)
    emit('saved', saved)
    emit('update:visible', false)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

defineExpose({ form, save, accountOptions, categories })
</script>

<template>
  <Dialog
    :visible="visible"
    :header="title"
    modal
    :style="{ width: '32rem' }"
    :breakpoints="{ '575px': '95vw' }"
    data-testid="entry-dialog"
    @update:visible="(v: boolean) => emit('update:visible', v)"
  >
    <form class="entry-form" @submit.prevent="save">
      <SelectButton
        :model-value="form.type"
        :options="TYPES"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        aria-label="Tipo"
        @update:model-value="changeType"
      />
      <label>
        Data
        <DatePicker v-model="form.date" date-format="dd/mm/yy" show-icon fluid />
      </label>
      <label>
        Account
        <Select
          v-model="form.accountId"
          :options="accountOptions"
          option-label="name"
          option-value="id"
          placeholder="Account"
          fluid
          data-testid="entry-account"
        />
      </label>
      <label>
        Categoria
        <Select
          v-model="form.categoryId"
          :options="categories"
          option-label="name"
          option-value="id"
          placeholder="Categoria"
          filter
          fluid
          data-testid="entry-category"
        />
      </label>
      <label>
        Importo
        <InputNumber
          v-model="form.amount"
          mode="currency"
          :currency="boards.currentBoard?.currency ?? 'EUR'"
          locale="it-IT"
          :min="0"
          fluid
          data-testid="entry-amount"
        />
      </label>
      <label>
        Descrizione
        <InputText
          v-model="form.description"
          maxlength="500"
          fluid
          data-testid="entry-description"
        />
      </label>
      <label>
        Tag
        <MultiSelect
          v-model="form.tagIds"
          :options="registry.tags"
          option-label="name"
          option-value="id"
          placeholder="Nessun tag"
          display="chip"
          filter
          fluid
        />
      </label>
      <label>
        Spalma nel cashflow su
        <InputNumber
          v-model="form.cashflowMonths"
          suffix=" mesi"
          :min="2"
          :max="120"
          show-buttons
          placeholder="no (un solo mese)"
          fluid
          data-testid="entry-cashflow"
        />
        <small class="hint"
          >Per spese annuali (assicurazione, bollo…): nella vista cashflow l'importo si divide sui
          mesi indicati. Statistiche e obiettivi usano l'importo intero.</small
        >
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
          data-testid="entry-save"
        />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.entry-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.entry-form label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.hint {
  color: var(--p-text-muted-color);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
