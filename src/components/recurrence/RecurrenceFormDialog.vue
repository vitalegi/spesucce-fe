<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import SelectButton from 'primevue/selectbutton'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import MultiSelect from 'primevue/multiselect'
import Message from 'primevue/message'
import { recurrencesApi } from '@/api/recurrences'
import { entriesApi } from '@/api/entries'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatDate, formatMoney } from '@/composables/format'
import { withType } from '@/components/entry/entryForm'
import {
  FREQUENCIES,
  emptyRecurrenceForm,
  formFromRecurrence,
  isComplete,
  toRequest,
  type RecurrenceForm,
} from './recurrenceForm'
import {
  MAX_INSTALLMENTS,
  MIN_INSTALLMENTS,
  installmentRequests,
  isInstallmentPlanComplete,
} from './installments'
import type { CategoryType, Recurrence, RecurrenceScope } from '@/types/api'

/**
 * Inserimento e modifica di una ricorrenza. Se aperta da un'occorrenza (`occurrenceDate`), modifica ed eliminazione
 * chiedono l'ambito: tutta la serie oppure questa occorrenza e le successive.
 * Per una nuova serie c'e' anche la modalita' "Totale a rate": l'importo totale si divide in N rate (resto sulla prima)
 * e si creano N movimenti normali, senza ricorrenza.
 */
const props = defineProps<{
  visible: boolean
  recurrence: Recurrence | null
  occurrenceDate: string | null
}>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [] }>()

const boards = useBoardsStore()
const registry = useRegistryStore()
const confirm = useConfirm()

const TYPES: { label: string; value: CategoryType }[] = [
  { label: 'Uscita', value: 'EXPENSE' },
  { label: 'Entrata', value: 'INCOME' },
]

type Mode = 'FIXED' | 'INSTALLMENTS'
const MODES: { label: string; value: Mode }[] = [
  { label: 'Importo fisso', value: 'FIXED' },
  { label: 'Totale a rate', value: 'INSTALLMENTS' },
]

const form = ref<RecurrenceForm>(initialForm())
const mode = ref<Mode>('FIXED')
const installments = ref<number | null>(null)
const scope = ref<RecurrenceScope>('ALL')
const saving = ref(false)
const error = ref<string | null>(null)

function initialForm(): RecurrenceForm {
  return props.recurrence
    ? formFromRecurrence(props.recurrence)
    : emptyRecurrenceForm(registry.favouriteAccountId)
}

watch(
  () => [props.visible, props.recurrence] as const,
  ([visible]) => {
    if (visible) {
      form.value = initialForm()
      mode.value = 'FIXED'
      installments.value = null
      scope.value = 'ALL'
      error.value = null
    }
  },
)

const askScope = computed(() => props.recurrence !== null && props.occurrenceDate !== null)
const scopes = computed(() => [
  { label: 'Tutte le occorrenze', value: 'ALL' as RecurrenceScope },
  {
    label: `Dal ${props.occurrenceDate ? formatDate(props.occurrenceDate) : ''} in poi`,
    value: 'FUTURE' as RecurrenceScope,
  },
])
const accountOptions = computed(() => registry.usableAccounts(props.recurrence?.accountId ?? null))
const categories = computed(() =>
  registry.usableCategoriesByType(form.value.type, props.recurrence?.categoryId ?? null),
)
const isPlan = computed(() => props.recurrence === null && mode.value === 'INSTALLMENTS')
const complete = computed(() =>
  isPlan.value ? isInstallmentPlanComplete(form.value, installments.value) : isComplete(form.value),
)
/** Anteprima delle rate (data e importo), solo con un piano completo. */
const preview = computed(() =>
  isPlan.value && complete.value ? installmentRequests(form.value, installments.value!) : [],
)
const currency = computed(() => boards.currentBoard?.currency ?? 'EUR')

function changeType(type: CategoryType | null) {
  if (type) form.value = withType(form.value, type, registry.categories)
}

/** Ambito e data dell'occorrenza, solo se la ricorrenza e' stata aperta da un'occorrenza. */
const scopeArgs = (): [RecurrenceScope?, string?] =>
  askScope.value ? [scope.value, props.occurrenceDate!] : []

async function run(action: (boardId: number) => Promise<unknown>) {
  if (boards.currentBoardId === null) return
  saving.value = true
  error.value = null
  try {
    await action(boards.currentBoardId)
    emit('saved')
    emit('update:visible', false)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

/** Crea un movimento per rata; se una creazione fallisce elimina quelle gia' create (tutto o niente). */
async function createInstallments(boardId: number) {
  const created: number[] = []
  try {
    for (const request of installmentRequests(form.value, installments.value!)) {
      const entry = await entriesApi.create(boardId, request)
      if (entry.id !== null) created.push(entry.id)
    }
  } catch (e) {
    if (created.length > 0) await entriesApi.bulkDelete(boardId, created).catch(() => undefined)
    throw e
  }
}

async function save() {
  if (isPlan.value) {
    if (complete.value) await run(createInstallments)
    return
  }
  if (!isComplete(form.value)) return
  const request = toRequest(form.value)
  await run((boardId) =>
    props.recurrence
      ? recurrencesApi.update(boardId, props.recurrence.id, request, ...scopeArgs())
      : recurrencesApi.create(boardId, request),
  )
}

async function remove() {
  const recurrence = props.recurrence
  if (!recurrence) return
  await run((boardId) => recurrencesApi.remove(boardId, recurrence.id, ...scopeArgs()))
}

function askRemove() {
  confirm.require({
    header:
      askScope.value && scope.value === 'FUTURE'
        ? 'Eliminare questa occorrenza e le successive?'
        : 'Eliminare tutta la ricorrenza?',
    message: form.value.description || 'Ricorrenza',
    rejectProps: { label: 'Annulla', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Elimina', severity: 'danger' },
    accept: () => void remove(),
  })
}

defineExpose({ form, scope, mode, installments, save, remove })
</script>

<template>
  <Dialog
    :visible="visible"
    :header="recurrence ? 'Modifica ricorrenza' : 'Nuova ricorrenza'"
    modal
    :style="{ width: '34rem' }"
    :breakpoints="{ '575px': '95vw' }"
    data-testid="recurrence-dialog"
    @update:visible="(v: boolean) => emit('update:visible', v)"
  >
    <form class="recurrence-form" @submit.prevent="save">
      <div v-if="askScope" class="scope">
        <span>Applica a</span>
        <SelectButton
          v-model="scope"
          :options="scopes"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-label="Ambito della modifica"
        />
      </div>
      <SelectButton
        v-if="!recurrence"
        v-model="mode"
        :options="MODES"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        aria-label="Modalita'"
      />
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
        Frequenza
        <Select
          v-model="form.frequency"
          :options="FREQUENCIES"
          option-label="label"
          option-value="value"
          fluid
        />
      </label>
      <div class="range">
        <label>
          {{ isPlan ? 'Prima rata' : 'Dal' }}
          <DatePicker
            v-model="form.startDate"
            date-format="dd/mm/yy"
            show-icon
            fluid
            :disabled="askScope && scope === 'FUTURE'"
          />
        </label>
        <label v-if="isPlan">
          Numero di rate
          <InputNumber
            v-model="installments"
            :min="MIN_INSTALLMENTS"
            :max="MAX_INSTALLMENTS"
            :use-grouping="false"
            fluid
            data-testid="installments-count"
          />
        </label>
        <label v-else>
          Al (facoltativo)
          <DatePicker v-model="form.endDate" date-format="dd/mm/yy" show-icon show-clear fluid />
        </label>
      </div>
      <label>
        Account
        <Select
          v-model="form.accountId"
          :options="accountOptions"
          option-label="name"
          option-value="id"
          placeholder="Account"
          fluid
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
        />
      </label>
      <label>
        {{ isPlan ? 'Importo totale' : 'Importo' }}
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
      <div v-if="preview.length > 0" class="preview" data-testid="installment-preview">
        <span>Rate che verranno create come movimenti:</span>
        <ul>
          <li v-for="(rate, i) in preview" :key="rate.date">
            {{ i + 1 }}. {{ formatDate(rate.date) }} · {{ formatMoney(rate.amount, currency) }}
          </li>
        </ul>
      </div>
      <Message v-if="error" severity="error">{{ error }}</Message>
      <div class="actions">
        <Button
          v-if="recurrence"
          label="Elimina"
          icon="pi pi-trash"
          severity="danger"
          text
          class="delete"
          :disabled="saving"
          @click="askRemove"
        />
        <Button label="Annulla" severity="secondary" text @click="emit('update:visible', false)" />
        <Button
          type="submit"
          label="Salva"
          icon="pi pi-check"
          :loading="saving"
          :disabled="!complete"
        />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.recurrence-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.recurrence-form label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.scope {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  padding: 0.5rem;
  border-radius: 6px;
  background: var(--p-highlight-background);
}

.range {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.preview {
  font-size: 0.9rem;
  max-height: 12rem;
  overflow-y: auto;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  background: var(--p-highlight-background);
}

.preview ul {
  margin: 0.25rem 0 0;
  padding-left: 1rem;
  list-style: none;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.delete {
  margin-right: auto;
}
</style>
