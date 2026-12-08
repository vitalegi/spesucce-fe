<script setup lang="ts">
import DecimalInput from '@/components/common/DecimalInput.vue'
import DateField from '@/components/common/DateField.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { computed, ref, watch } from 'vue'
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
  <UModal
    :open="visible"
    :title="goal ? 'Modifica obiettivo' : 'Nuovo obiettivo'"
    @update:open="(v: boolean) => emit('update:visible', v)"
  >
    <template #body>
      <form class="goal-form" @submit.prevent="submit">
        <label>
          Ambito
          <USelectMenu
            :search-input="false"
            :model-value="form.categoryId ?? undefined"
            @update:model-value="(v: number | null | undefined) => (form.categoryId = v ?? null)"
            :items="scopes"
            label-key="label"
            value-key="value"
            class="w-full"
          />
        </label>
        <label class="inline">
          <USwitch v-model="form.always" />
          Vale sempre (default)
        </label>
        <div v-if="!form.always" class="range">
          <label>
            Dal
            <DateField v-model="form.validFrom" />
          </label>
          <label>
            Al
            <DateField v-model="form.validTo" />
          </label>
        </div>
        <fieldset class="shares">
          <legend>Quota delle uscite per account</legend>
          <label v-for="share in form.shares" :key="share.accountId" class="share">
            <span>{{ share.name }}</span>
            <span class="percentage">
              <DecimalInput
                v-model="share.percentage"
                :min="0"
                :max="100"
                :min-fraction-digits="0"
                :max-fraction-digits="6"
                :aria-label="`Quota di ${share.name}`"
                class="w-32"
              />
              %
            </span>
          </label>
          <p :class="['total', { wrong: !totalOk }]" data-testid="goal-total">
            Totale {{ total.toLocaleString('it-IT', { maximumFractionDigits: 6 }) }}%
            <span v-if="!totalOk">: deve essere 100%</span>
          </p>
        </fieldset>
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
          />
        </div>
      </form>
    </template>
  </UModal>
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
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  padding: 0.75rem;
}

.total {
  margin: 0;
  text-align: right;
  font-weight: 600;
}

.total.wrong {
  color: var(--ui-error);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
