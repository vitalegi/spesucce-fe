<script setup lang="ts">
import { computed } from 'vue'
import { confirmState, resolveConfirm } from '@/composables/confirm'

const pending = confirmState()
const open = computed(() => pending.value !== null)
</script>

<template>
  <UModal
    :open="open"
    :title="pending?.header"
    :description="pending?.message"
    :ui="{ footer: 'justify-end' }"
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
