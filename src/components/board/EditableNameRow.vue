<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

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
      <InputText
        v-model="draft"
        :maxlength="maxlength ?? 100"
        aria-label="Nuovo nome"
        size="small"
        autofocus
        @keydown.enter.prevent="confirmEdit"
        @keydown.esc="editing = false"
      />
      <Button icon="pi pi-check" aria-label="Conferma" text size="small" @click="confirmEdit" />
      <Button
        icon="pi pi-times"
        aria-label="Annulla"
        text
        size="small"
        severity="secondary"
        @click="editing = false"
      />
    </template>
    <template v-else>
      <span class="name">{{ name }}</span>
      <slot />
      <template v-if="editable">
        <Button
          icon="pi pi-pencil"
          aria-label="Rinomina"
          text
          size="small"
          severity="secondary"
          @click="startEdit"
        />
        <Button
          icon="pi pi-trash"
          aria-label="Elimina"
          text
          size="small"
          severity="danger"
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
