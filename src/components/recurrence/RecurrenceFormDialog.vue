<script setup lang="ts">
import { toOptions } from '@/composables/options'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import DateField from '@/components/common/DateField.vue'
import DecimalInput from '@/components/common/DecimalInput.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, ref, watch } from 'vue'
import { useConfirm } from '@/composables/confirm'
import { recurrencesApi } from '@/api/recurrences'
import { transferRecurrencesApi } from '@/api/transferRecurrences'
import { createOrQueue } from '@/offline/createOrQueue'
import { online } from '@/offline/network'
import { useOfflineQueue, type QueuedOperation } from '@/stores/offlineQueue'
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
  emptyTransferRecurrenceForm,
  formFromTransferRecurrence,
  isComplete as isTransferComplete,
  toRequest as toTransferRequest,
  type TransferRecurrenceForm,
} from './transferRecurrenceForm'
import {
  MAX_INSTALLMENTS,
  MIN_INSTALLMENTS,
  installmentRequests,
  isInstallmentPlanComplete,
} from './installments'
import type { CategoryType, Recurrence, RecurrenceScope, TransferRecurrence } from '@/types/api'

/**
 * Inserimento e modifica di una ricorrenza, di movimenti o di trasferimenti: per una serie nuova si sceglie il tipo
 * (Movimento/Trasferimento), una serie esistente resta del suo tipo. Se aperta da un'occorrenza (`occurrenceDate`),
 * modifica ed eliminazione chiedono l'ambito: tutta la serie oppure questa occorrenza e le successive.
 * Per una nuova serie c'e' anche la modalita' "Totale a rate": l'importo totale si divide in N rate (resto sulla prima)
 * e si creano N movimenti normali, senza ricorrenza.
 */
const props = defineProps<{
  visible: boolean
  recurrence: Recurrence | null
  occurrenceDate: string | null
  /** ricorrenza in coda offline da correggere (FE-19) */
  queued?: QueuedOperation<'recurrence'> | null
  /** trasferimento ricorrente da modificare, in alternativa a `recurrence` */
  transferRecurrence?: TransferRecurrence | null
  /** trasferimento ricorrente in coda offline da correggere (FE-19) */
  queuedTransfer?: QueuedOperation<'transferRecurrence'> | null
}>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  saved: []
  /** salvata nella coda offline: si invia al ritorno della rete */
  queued: []
}>()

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

type Kind = 'ENTRY' | 'TRANSFER'
const KINDS: { label: string; value: Kind }[] = [
  { label: 'Movimento', value: 'ENTRY' },
  { label: 'Trasferimento', value: 'TRANSFER' },
]

const form = ref<RecurrenceForm>(initialForm())
const kind = ref<Kind>(initialKind())
const transferForm = ref<TransferRecurrenceForm>(initialTransferForm())
const mode = ref<Mode>('FIXED')
const installments = ref<number | null>(null)
const scope = ref<RecurrenceScope>('ALL')
const saving = ref(false)
const error = ref<string | null>(null)

function initialForm(): RecurrenceForm {
  if (props.recurrence) return formFromRecurrence(props.recurrence)
  if (props.queued) {
    const request = props.queued.request
    return formFromRecurrence({
      ...request,
      categoryType: registry.categoryType(request.categoryId),
    })
  }
  return emptyRecurrenceForm(registry.favouriteAccountId)
}

function initialKind(): Kind {
  return props.transferRecurrence || props.queuedTransfer ? 'TRANSFER' : 'ENTRY'
}

function initialTransferForm(): TransferRecurrenceForm {
  if (props.transferRecurrence) return formFromTransferRecurrence(props.transferRecurrence)
  if (props.queuedTransfer) return formFromTransferRecurrence(props.queuedTransfer.request)
  return emptyTransferRecurrenceForm(registry.favouriteAccountId)
}

watch(
  () =>
    [
      props.visible,
      props.recurrence,
      props.queued,
      props.transferRecurrence,
      props.queuedTransfer,
    ] as const,
  ([visible]) => {
    if (visible) {
      form.value = initialForm()
      kind.value = initialKind()
      transferForm.value = initialTransferForm()
      mode.value = 'FIXED'
      installments.value = null
      scope.value = 'ALL'
      error.value = null
    }
  },
)

/** serie salvata in modifica, di movimenti o di trasferimenti */
const series = computed(() => props.recurrence ?? props.transferRecurrence ?? null)
/** il tipo si sceglie solo per una serie nuova, non in modifica ne' in correzione dalla coda */
const canChooseKind = computed(
  () => series.value === null && !props.queued && !props.queuedTransfer,
)
/** form del tipo scelto: frequenza, date, importo e descrizione sono comuni ai due */
const active = computed(() => (kind.value === 'TRANSFER' ? transferForm.value : form.value))
const title = computed(() => {
  if (kind.value === 'TRANSFER') {
    return series.value ? 'Modifica trasferimento ricorrente' : 'Nuovo trasferimento ricorrente'
  }
  return series.value ? 'Modifica ricorrenza' : 'Nuova ricorrenza'
})
const askScope = computed(() => series.value !== null && props.occurrenceDate !== null)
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
// un account chiuso resta proponibile solo se e' gia' usato dalla serie in modifica
const fromAccounts = computed(() =>
  registry.usableAccounts(props.transferRecurrence?.fromAccountId ?? null),
)
const toAccounts = computed(() =>
  registry.usableAccounts(props.transferRecurrence?.toAccountId ?? null),
)
const sameAccounts = computed(
  () =>
    transferForm.value.fromAccountId !== null &&
    transferForm.value.fromAccountId === transferForm.value.toAccountId,
)
const isPlan = computed(
  () => series.value === null && kind.value === 'ENTRY' && mode.value === 'INSTALLMENTS',
)
const complete = computed(() => {
  if (kind.value === 'TRANSFER') return isTransferComplete(transferForm.value)
  return isPlan.value
    ? isInstallmentPlanComplete(form.value, installments.value)
    : isComplete(form.value)
})
/** Anteprima delle rate (data e importo), solo con un piano completo. */
const preview = computed(() =>
  isPlan.value && complete.value ? installmentRequests(form.value, installments.value!) : [],
)
const currency = computed(() => boards.currentBoard?.currency ?? 'EUR')

function changeType(type: CategoryType | null) {
  if (type) form.value = withType(form.value, type, registry.categories)
}

/** Cambio di tipo di una serie nuova: frequenza, date, importo e descrizione restano quelli gia' scritti. */
function changeKind(next: Kind) {
  if (next === kind.value) return
  const { frequency, startDate, endDate, amount, description } = active.value
  const shared = { frequency, startDate, endDate, amount, description }
  if (next === 'TRANSFER') transferForm.value = { ...transferForm.value, ...shared }
  else form.value = { ...form.value, ...shared }
  kind.value = next
}

/** Ambito e data dell'occorrenza, solo se la ricorrenza e' stata aperta da un'occorrenza. */
const scopeArgs = (): [RecurrenceScope?, string?] =>
  askScope.value ? [scope.value, props.occurrenceDate!] : []

async function run(action: (boardId: number) => Promise<unknown>) {
  if (boards.currentBoardId === null) return
  saving.value = true
  error.value = null
  try {
    const outcome = await action(boards.currentBoardId)
    if (outcome === 'queued') emit('queued')
    else emit('saved')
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

/** Senza rete le rate vanno in coda come movimenti singoli (FE-19). */
async function createOrQueueInstallments(boardId: number) {
  if (online.value) return createInstallments(boardId)
  const queue = useOfflineQueue()
  for (const request of installmentRequests(form.value, installments.value!)) {
    queue.enqueue('entry', boardId, request)
  }
  return 'queued' as const
}

async function saveTransfer() {
  if (!isTransferComplete(transferForm.value)) return
  const request = toTransferRequest(transferForm.value)
  const saved = props.transferRecurrence
  await run((boardId) =>
    saved
      ? transferRecurrencesApi.update(boardId, saved.id, request, ...scopeArgs())
      : // nuova serie: senza rete va nella coda offline (FE-19)
        createOrQueue(
          'transferRecurrence',
          boardId,
          request,
          () => transferRecurrencesApi.create(boardId, request),
          props.queuedTransfer?.id,
        ),
  )
}

async function save() {
  if (kind.value === 'TRANSFER') return saveTransfer()
  if (isPlan.value) {
    if (complete.value) await run(createOrQueueInstallments)
    return
  }
  if (!isComplete(form.value)) return
  const request = toRequest(form.value)
  const recurrence = props.recurrence
  await run((boardId) =>
    recurrence
      ? recurrencesApi.update(boardId, recurrence.id, request, ...scopeArgs())
      : // nuova ricorrenza: senza rete va nella coda offline (FE-19)
        createOrQueue(
          'recurrence',
          boardId,
          request,
          () => recurrencesApi.create(boardId, request),
          props.queued?.id,
        ),
  )
}

async function remove() {
  const transferRecurrence = props.transferRecurrence
  if (transferRecurrence) {
    await run((boardId) =>
      transferRecurrencesApi.remove(boardId, transferRecurrence.id, ...scopeArgs()),
    )
    return
  }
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
    message: active.value.description || 'Ricorrenza',
    acceptLabel: 'Elimina',
    danger: true,
    accept: () => void remove(),
  })
}

defineExpose({ form, transferForm, kind, scope, mode, installments, save, remove })
</script>

<template>
  <UModal
    :open="visible"
    :title="title"
    data-testid="recurrence-dialog"
    @update:open="(v: boolean) => emit('update:visible', v)"
  >
    <template #body>
      <form class="recurrence-form" @submit.prevent="save">
        <div v-if="askScope" class="scope">
          <span>Applica a</span>
          <SegmentedControl v-model="scope" :options="scopes" group-label="Ambito della modifica" />
        </div>
        <div v-if="canChooseKind" data-testid="recurrence-kind">
          <SegmentedControl
            :model-value="kind"
            :options="KINDS"
            group-label="Ricorrenza di"
            @update:model-value="changeKind"
          />
        </div>
        <SegmentedControl
          v-if="!series && kind === 'ENTRY'"
          v-model="mode"
          :options="MODES"
          group-label="Modalita'"
        />
        <SegmentedControl
          v-if="kind === 'ENTRY'"
          :model-value="form.type"
          :options="TYPES"
          group-label="Tipo"
          @update:model-value="changeType"
        />
        <label>
          Frequenza
          <USelect
            v-model="active.frequency"
            :items="FREQUENCIES"
            label-key="label"
            value-key="value"
            class="w-full"
          />
        </label>
        <div class="range">
          <label>
            {{ isPlan ? 'Prima rata' : 'Dal' }}
            <DateField v-model="active.startDate" :disabled="askScope && scope === 'FUTURE'" />
          </label>
          <label v-if="isPlan">
            Numero di rate
            <UInputNumber
              v-model="installments"
              :min="MIN_INSTALLMENTS"
              :max="MAX_INSTALLMENTS"
              :format-options="{ useGrouping: false }"
              data-testid="installments-count"
            />
          </label>
          <label v-else>
            Al (facoltativo)
            <DateField v-model="active.endDate" aria-label="Fine (facoltativa)" />
          </label>
        </div>
        <div v-if="kind === 'TRANSFER'" class="transfer-accounts" data-testid="transfer-accounts">
          <label>
            Da
            <USelect
              :model-value="transferForm.fromAccountId ?? undefined"
              @update:model-value="
                (v: number | null | undefined) => (transferForm.fromAccountId = v ?? null)
              "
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
              :model-value="transferForm.toAccountId ?? undefined"
              @update:model-value="
                (v: number | null | undefined) => (transferForm.toAccountId = v ?? null)
              "
              :items="toOptions(toAccounts)"
              label-key="name"
              value-key="id"
              placeholder="Account di destinazione"
              class="w-full"
            />
          </label>
          <AppMessage v-if="sameAccounts" severity="warn" class="span-2">
            Origine e destinazione devono essere account diversi.
          </AppMessage>
        </div>
        <label v-if="kind === 'ENTRY'">
          Account
          <USelect
            :model-value="form.accountId ?? undefined"
            @update:model-value="(v: number | null | undefined) => (form.accountId = v ?? null)"
            :items="toOptions(accountOptions)"
            label-key="name"
            value-key="id"
            placeholder="Account"
            class="w-full"
          />
        </label>
        <label v-if="kind === 'ENTRY'">
          Categoria
          <USelectMenu
            :search-input="false"
            :model-value="form.categoryId ?? undefined"
            @update:model-value="(v: number | null | undefined) => (form.categoryId = v ?? null)"
            :items="toOptions(categories)"
            label-key="name"
            value-key="id"
            placeholder="Categoria"
            class="w-full"
          />
        </label>
        <label>
          {{ isPlan ? 'Importo totale' : 'Importo' }}
          <DecimalInput v-model="active.amount" :min="0" />
        </label>
        <label>
          Descrizione
          <UInput v-model="active.description" maxlength="500" class="w-full" />
        </label>
        <label v-if="kind === 'ENTRY'">
          Tag
          <USelectMenu
            :search-input="false"
            multiple
            v-model="form.tagIds"
            :items="registry.tags"
            label-key="name"
            value-key="id"
            placeholder="Nessun tag"
            class="w-full"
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
        <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
        <div class="actions">
          <UButton
            v-if="series"
            label="Elimina"
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            class="delete"
            :disabled="saving"
            @click="askRemove"
          />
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
          />
        </div>
      </form>
    </template>
  </UModal>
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
  background: var(--ui-bg-elevated);
}

.range {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.transfer-accounts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.span-2 {
  grid-column: 1 / -1;
}

.preview {
  font-size: 0.9rem;
  max-height: 12rem;
  overflow-y: auto;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  background: var(--ui-bg-elevated);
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
