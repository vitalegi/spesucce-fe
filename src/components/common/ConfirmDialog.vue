<script setup lang="ts">
import { computed } from 'vue'
import { confirmState, resolveConfirm } from '@/composables/confirm'

const pending = confirmState()
const open = computed(() => pending.value !== null)
</script>

<!--
  z-[60]: la conferma puo' partire da dentro un altro modale (es. "Elimina" nel dialog di una ricorrenza). I modali
  stanno nel body in ordine di montaggio, non di apertura: senza z-index questo, montato per primo in App, resterebbe
  sotto l'altro modale, che a sua volta lascia passare i tocchi (pointer-events: none) ai pulsanti invisibili.
-->
<template>
  <UModal
    :open="open"
    :title="pending?.header"
    :description="pending?.message"
    :ui="{ overlay: 'z-[60]', content: 'z-[60]', footer: 'justify-end' }"
    data-testid="confirm-dialog"
    @update:open="(value: boolean) => !value && resolveConfirm(false)"
  >
    <template #footer>
      <UButton label="Annulla" color="neutral" variant="outline" @click="resolveConfirm(false)" />
      <UButton
        :label="pending?.acceptLabel ?? 'Conferma'"
        :color="pending?.danger ? 'error' : 'primary'"
        data-testid="confirm-accept"
        @click="resolveConfirm(true)"
      />
    </template>
  </UModal>
</template>
