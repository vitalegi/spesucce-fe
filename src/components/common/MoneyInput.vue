<script setup lang="ts">
/** Importo con due decimali in formato it-IT (1.234,56), senza pulsanti +/-: tastiera decimale su mobile. */
defineProps<{ modelValue: number | null; min?: number; placeholder?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()
</script>

<template>
  <UInputNumber
    :model-value="modelValue ?? undefined"
    locale="it-IT"
    :format-options="{ minimumFractionDigits: 2, maximumFractionDigits: 2 }"
    :min="min"
    :placeholder="placeholder"
    :increment="false"
    :decrement="false"
    inputmode="decimal"
    @update:model-value="(v: number | null | undefined) => emit('update:modelValue', v ?? null)"
  />
</template>
