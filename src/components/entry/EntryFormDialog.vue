<script setup lang="ts">
import { toOptions } from '@/composables/options'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import DateField from '@/components/common/DateField.vue'
import DecimalInput from '@/components/common/DecimalInput.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, ref, watch } from 'vue'
import { entriesApi } from '@/api/entries'
import { createOrQueue } from '@/offline/createOrQueue'
import type { QueuedOperation } from '@/stores/offlineQueue'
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

const props = defineProps<{
  visible: boolean
  entry: Entry | null
  /** movimento in coda offline da correggere (FE-19) */
  queued?: QueuedOperation<'entry'> | null
}>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  saved: [entry: Entry]
  /** salvato nella coda offline: si invia al ritorno della rete */
  queued: []
}>()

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
  if (props.entry) return formFromEntry(props.entry)
  if (props.queued) {
    const request = props.queued.request
    return formFromEntry({ ...request, categoryType: registry.categoryType(request.categoryId) })
  }
  return emptyForm(registry.favouriteAccountId)
}

// Ogni apertura riparte dal movimento indicato o da un form nuovo
watch(
  () => [props.visible, props.entry, props.queued] as const,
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
    const boardId = boards.currentBoardId
    const request = toRequest(form.value)
    if (props.entry?.id != null) {
      emit('saved', await entriesApi.update(boardId, props.entry.id, request))
    } else {
      // nuovo movimento: senza rete va nella coda offline (FE-19)
      let saved: Entry | null = null
      const outcome = await createOrQueue(
        'entry',
        boardId,
        request,
        async () => (saved = await entriesApi.create(boardId, request)),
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

defineExpose({ form, save, accountOptions, categories })
</script>

<template>
  <UModal
    :open="visible"
    :title="title"
    data-testid="entry-dialog"
    @update:open="(v: boolean) => emit('update:visible', v)"
  >
    <template #body>
      <form class="entry-form" @submit.prevent="save">
        <SegmentedControl
          :model-value="form.type"
          :options="TYPES"
          group-label="Tipo"
          @update:model-value="changeType"
        />
        <label>
          Data
          <DateField v-model="form.date" />
        </label>
        <label>
          Account
          <USelect
            :model-value="form.accountId ?? undefined"
            @update:model-value="(v: number | null | undefined) => (form.accountId = v ?? null)"
            :items="toOptions(accountOptions)"
            label-key="name"
            value-key="id"
            placeholder="Account"
            class="w-full"
            data-testid="entry-account"
          />
        </label>
        <label>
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
            data-testid="entry-category"
          />
        </label>
        <label>
          Importo
          <DecimalInput v-model="form.amount" :min="0" data-testid="entry-amount" />
        </label>
        <label>
          Descrizione
          <UInput
            v-model="form.description"
            maxlength="500"
            class="w-full"
            data-testid="entry-description"
          />
        </label>
        <label>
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
        <label>
          Spalma nel cashflow su
          <UInputNumber
            v-model="form.cashflowMonths"
            locale="it-IT"
            :format-options="{ style: 'unit', unit: 'month', unitDisplay: 'long' }"
            :min="2"
            :max="120"
            placeholder="no (un solo mese)"
            data-testid="entry-cashflow"
          />
          <small class="hint"
            >Per spese annuali (assicurazione, bollo…): nella vista cashflow l'importo si divide sui
            mesi indicati. Statistiche e obiettivi usano l'importo intero.</small
          >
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
            data-testid="entry-save"
          />
        </div>
      </form>
    </template>
  </UModal>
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
  color: var(--ui-text-muted);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
