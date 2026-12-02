<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ name: string; editable: boolean; maxlength?: number }>()
const emit = defineEmits<{ rename: [name: string]; remove: [] }>()

const editing = ref(false)
const draft = ref('')

function startEdit() {
  draft.value = props.name
  editing.value = true
}

function confirmEdit() {
  const value = draft.value.trim()
  if (value && value !== props.name) emit('rename', value)
  editing.value = false
}
</script>

<template>
  <div class="row">
    <template v-if="editing">
      <UInput
        v-model="draft"
        :maxlength="maxlength ?? 100"
        aria-label="Nuovo nome"
        size="sm"
        autofocus
        @keydown.enter.prevent="confirmEdit"
        @keydown.esc="editing = false"
      />
      <UButton
        icon="i-lucide-check"
        aria-label="Conferma"
        variant="ghost"
        size="sm"
        @click="confirmEdit"
      />
      <UButton
        icon="i-lucide-x"
        aria-label="Annulla"
        variant="ghost"
        size="sm"
        color="neutral"
        @click="editing = false"
      />
    </template>
    <template v-else>
      <span class="name">{{ name }}</span>
      <slot />
      <template v-if="editable">
        <UButton
          icon="i-lucide-pencil"
          aria-label="Rinomina"
          variant="ghost"
          size="sm"
          color="neutral"
          @click="startEdit"
        />
        <UButton
          icon="i-lucide-trash-2"
          aria-label="Elimina"
          variant="ghost"
          size="sm"
          color="error"
          @click="emit('remove')"
        />
      </template>
    </template>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.5rem;
}

.name {
  min-width: 8rem;
}
</style>
