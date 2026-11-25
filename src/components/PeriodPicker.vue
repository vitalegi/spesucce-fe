<script setup lang="ts">
import Button from 'primevue/button'
import SelectButton from 'primevue/selectbutton'
import {
  PERIOD_KINDS,
  periodLabel,
  shiftPeriod,
  type Period,
  type PeriodKind,
} from '@/composables/period'

/** Periodo con tipo (mese, anno, 30/90 giorni, tutto) e navigazione avanti/indietro. */
const props = defineProps<{ modelValue: Period }>()
const emit = defineEmits<{ 'update:modelValue': [value: Period] }>()

function setKind(kind: PeriodKind | null) {
  if (kind) emit('update:modelValue', { kind, anchor: new Date() })
}

function shift(step: number) {
  emit('update:modelValue', shiftPeriod(props.modelValue, step))
}
</script>

<template>
  <div class="period">
    <SelectButton
      :model-value="modelValue.kind"
      :options="PERIOD_KINDS"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      aria-label="Periodo"
      @update:model-value="setKind"
    />
    <div class="nav">
      <Button
        icon="pi pi-chevron-left"
        text
        aria-label="Periodo precedente"
        :disabled="modelValue.kind === 'all'"
        @click="shift(-1)"
      />
      <span class="period-label" data-testid="period-label">{{ periodLabel(modelValue) }}</span>
      <Button
        icon="pi pi-chevron-right"
        text
        aria-label="Periodo successivo"
        :disabled="modelValue.kind === 'all'"
        @click="shift(1)"
      />
    </div>
  </div>
</template>

<style scoped>
.period {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 1rem 0;
}

.period :deep(.p-togglebutton) {
  white-space: nowrap;
}

@media (max-width: 768px) {
  .period {
    flex-direction: column;
    align-items: stretch;
  }

  .period :deep(.p-selectbutton) {
    display: flex;
  }

  .period :deep(.p-togglebutton) {
    flex: 1;
    padding-inline: 0.25rem;
  }

  .nav {
    justify-content: space-between;
  }
}

.nav {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.period-label {
  min-width: 12rem;
  text-align: center;
  font-weight: 600;
  text-transform: capitalize;
}
</style>
