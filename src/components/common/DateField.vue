<script setup lang="ts">
import { computed } from 'vue'
import { toIsoDate } from '@/composables/format'

/**
 * Data come `Date` locale (mezzanotte), con il selettore nativo del sistema: su iPhone apre la ruota delle date,
 * su desktop il calendario del browser; il formato mostrato segue la lingua del sistema.
 */
const props = defineProps<{ modelValue: Date | null; required?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: Date | null] }>()

const iso = computed(() => (props.modelValue ? toIsoDate(props.modelValue) : ''))

function onInput(value: string | number) {
  const text = String(value ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    emit('update:modelValue', null)
    return
  }
  const [y, m, d] = text.split('-').map(Number)
  emit('update:modelValue', new Date(y!, m! - 1, d))
}
</script>

<template>
  <UInput
    type="date"
    :model-value="iso"
    :required="required"
    icon="i-lucide-calendar"
    @update:model-value="onInput"
  />
</template>
