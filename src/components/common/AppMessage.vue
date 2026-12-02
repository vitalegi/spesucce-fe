<script setup lang="ts">
import { computed } from 'vue'

/** Messaggio in linea (errori, avvisi, informazioni): UAlert con il colore della severita'. */
const props = defineProps<{ severity: 'error' | 'info' | 'success' | 'warn' }>()

const color = computed(() => (props.severity === 'warn' ? 'warning' : props.severity))
const icon = computed(
  () =>
    ({
      error: 'i-lucide-circle-alert',
      warn: 'i-lucide-triangle-alert',
      info: 'i-lucide-info',
      success: 'i-lucide-circle-check',
    })[props.severity],
)
</script>

<template>
  <UAlert
    :color="color"
    variant="subtle"
    :icon="icon"
    class="my-2"
    :role="severity === 'error' ? 'alert' : 'status'"
  >
    <template #description><slot /></template>
  </UAlert>
</template>
