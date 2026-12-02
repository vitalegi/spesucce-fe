<script setup lang="ts" generic="T extends string">
/** Scelta tra poche opzioni affiancate (es. Uscita/Entrata, Mese/Anno): una sempre selezionata. */
defineProps<{
  modelValue: T
  options: readonly { label: string; value: T }[]
  /** nome accessibile del gruppo (aria-label) */
  groupLabel: string
  size?: 'sm' | 'md'
}>()
const emit = defineEmits<{ 'update:modelValue': [value: T] }>()
</script>

<template>
  <UFieldGroup class="segmented" role="group" :aria-label="groupLabel">
    <UButton
      v-for="option in options"
      :key="option.value"
      :label="option.label"
      :size="size ?? 'md'"
      :color="option.value === modelValue ? 'primary' : 'neutral'"
      :variant="option.value === modelValue ? 'solid' : 'outline'"
      :aria-pressed="option.value === modelValue"
      class="segment"
      @click="emit('update:modelValue', option.value)"
    />
  </UFieldGroup>
</template>

<style scoped>
.segment {
  justify-content: center;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .segmented {
    display: flex;
  }

  .segment {
    flex: 1;
    padding-inline: 0.25rem;
  }
}
</style>
