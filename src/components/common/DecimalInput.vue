<script setup lang="ts">
import { computed } from 'vue'

/**
 * Numero decimale in formato it-IT (1.234,56), senza pulsanti +/-: tastiera decimale su mobile. Di default un importo
 * a due decimali; per le percentuali degli obiettivi `minFractionDigits` 0 e `maxFractionDigits` 6.
 */
const props = withDefaults(
  defineProps<{
    modelValue: number | null
    min?: number
    max?: number
    placeholder?: string
    minFractionDigits?: number
    maxFractionDigits?: number
  }>(),
  {
    min: undefined,
    max: undefined,
    placeholder: undefined,
    minFractionDigits: 2,
    maxFractionDigits: 2,
  },
)
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()

const formatOptions = computed(() => ({
  minimumFractionDigits: props.minFractionDigits,
  maximumFractionDigits: props.maxFractionDigits,
}))

/**
 * Il punto (tastiera decimale non italiana) vale come separatore dei decimali: in it-IT sarebbe quello delle migliaia
 * e "12.34" diventerebbe 1234.
 */
function onKeydown(event: KeyboardEvent) {
  if (event.key !== '.') return
  const input = event.target as HTMLInputElement
  event.preventDefault()
  input.setRangeText(
    ',',
    input.selectionStart ?? input.value.length,
    input.selectionEnd ?? input.value.length,
    'end',
  )
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
</script>

<template>
  <!--
    step-snapping disattivato: con il passo di default (1) il NumberField arrotonda all'intero (8,50 -> 9,00).
    I decimali li limita formatOptions.
  -->
  <UInputNumber
    :model-value="modelValue ?? undefined"
    locale="it-IT"
    :format-options="formatOptions"
    :min="min"
    :max="max"
    :step-snapping="false"
    :placeholder="placeholder"
    :increment="false"
    :decrement="false"
    inputmode="decimal"
    @keydown="onKeydown"
    @update:model-value="(v: number | null | undefined) => emit('update:modelValue', v ?? null)"
  />
</template>
