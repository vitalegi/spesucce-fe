<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import DatePicker from 'primevue/datepicker'
import InputNumber from 'primevue/inputnumber'
import ToggleSwitch from 'primevue/toggleswitch'
import Message from 'primevue/message'
import { useRegistryStore } from '@/stores/registry'
import {
  TOLERANCE,
  emptyGoalForm,
  formFromGoal,
  isComplete,
  sharesTotal,
  toRequest,
  type GoalForm,
} from './goalForm'
import type { Goal, GoalRequest } from '@/types/api'

const props = defineProps<{
  visible: boolean
  goal: Goal | null
  saving: boolean
  error: string | null
}>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; submit: [request: GoalRequest] }>()

const registry = useRegistryStore()
const form = ref<GoalForm>(initialForm())

function initialForm(): GoalForm {
  return props.goal ? formFromGoal(props.goal, registry.accounts) : emptyGoalForm(registry.accounts)
}

watch(
  () => [props.visible, props.goal] as const,
  ([visible]) => {
    if (visible) form.value = initialForm()
  },
)

const total = computed(() => sharesTotal(form.value))
const totalOk = computed(() => Math.abs(total.value - 100) <= TOLERANCE)
const complete = computed(() => isComplete(form.value))
const scopes = computed(() => [
  { label: 'Tutte le uscite', value: null },
  ...registry
    .usableCategoriesByType('EXPENSE', props.goal?.categoryId ?? null)
    .map((c) => ({ label: c.name, value: c.id })),
])

function submit() {
  if (complete.value) emit('submit', toRequest(form.value))
}

defineExpose({ form, submit })
</script>

<template>
  <Dialog
    :visible="visible"
    :header="goal ? 'Modifica obiettivo' : 'Nuovo obiettivo'"
    modal
    :style="{ width: '34rem' }"
    :breakpoints="{ '575px': '95vw' }"
    @update:visible="(v: boolean) => emit('update:visible', v)"
  >
    <form class="goal-form" @submit.prevent="submit">
      <label>
        Ambito
        <Select
          v-model="form.categoryId"
          :options="scopes"
          option-label="label"
          option-value="value"
          filter
          fluid
        />
      </label>
      <label class="inline">
        <ToggleSwitch v-model="form.always" />
        Vale sempre (default)
      </label>
      <div v-if="!form.always" class="range">
        <label>
          Dal
          <DatePicker v-model="form.validFrom" date-format="dd/mm/yy" show-icon fluid />
        </label>
        <label>
          Al
          <DatePicker v-model="form.validTo" date-format="dd/mm/yy" show-icon fluid />
        </label>
      </div>
      <fieldset class="shares">
        <legend>Quota delle uscite per account</legend>
        <label v-for="share in form.shares" :key="share.accountId" class="share">
          <span>{{ share.name }}</span>
          <InputNumber
            v-model="share.percentage"
            suffix=" %"
            :min="0"
            :max="100"
            :max-fraction-digits="6"
            locale="it-IT"
            :input-style="{ width: '8rem', textAlign: 'right' }"
          />
        </label>
        <p :class="['total', { wrong: !totalOk }]" data-testid="goal-total">
          Totale {{ total.toLocaleString('it-IT', { maximumFractionDigits: 6 }) }}%
          <span v-if="!totalOk">: deve essere 100%</span>
        </p>
      </fieldset>
      <Message v-if="error" severity="error">{{ error }}</Message>
      <div class="actions">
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
.goal-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.goal-form label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.goal-form label.inline,
.goal-form label.share {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.share {
  justify-content: space-between;
}

.range {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.shares {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: 6px;
  padding: 0.75rem;
}

.total {
  margin: 0;
  text-align: right;
  font-weight: 600;
}

.total.wrong {
  color: var(--p-red-600);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
