<script setup lang="ts">
import { computed } from 'vue'

/** Etichetta breve (ruolo, stato, tag): UBadge con il colore della severita'. */
const props = defineProps<{
  value: string
  severity?: 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast'
}>()

const color = computed(
  () =>
    (
      ({
        success: 'success',
        secondary: 'neutral',
        info: 'info',
        warn: 'warning',
        danger: 'error',
        contrast: 'neutral',
      }) as const
    )[props.severity ?? 'info'] ?? 'primary',
)
</script>

<template>
  <UBadge :label="value" :color="color" variant="subtle" />
</template>
