<script setup lang="ts">
import SegmentedControl from '@/components/common/SegmentedControl.vue'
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

function setKind(kind: PeriodKind) {
  emit('update:modelValue', { kind, anchor: new Date() })
}

function shift(step: number) {
  emit('update:modelValue', shiftPeriod(props.modelValue, step))
}
</script>

<template>
  <div class="period">
    <SegmentedControl
      :model-value="modelValue.kind"
      :options="PERIOD_KINDS"
      group-label="Periodo"
      size="sm"
      @update:model-value="setKind"
    />
    <div class="nav">
      <UButton
        icon="i-lucide-chevron-left"
        variant="ghost"
        aria-label="Periodo precedente"
        class="icon-btn"
        :disabled="modelValue.kind === 'all'"
        @click="shift(-1)"
      />
      <span class="period-label" data-testid="period-label">{{ periodLabel(modelValue) }}</span>
      <UButton
        icon="i-lucide-chevron-right"
        variant="ghost"
        aria-label="Periodo successivo"
        class="icon-btn"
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

@media (max-width: 768px) {
  .period {
    flex-direction: column;
    align-items: stretch;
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
