<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import EditableNameRow from './EditableNameRow.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { useRegistryActions } from '@/composables/useRegistryActions'

const boards = useBoardsStore()
const registry = useRegistryStore()
const { error, run, confirmDelete } = useRegistryActions()

const name = ref('')

async function addTag() {
  if (!name.value.trim()) return
  if (await run(() => registry.createTag(name.value.trim()))) name.value = ''
}

defineExpose({ addTag })
</script>

<template>
  <div data-testid="tags-panel">
    <p class="hint">Eliminando un tag, viene tolto dai movimenti che lo usano.</p>
    <ul class="list">
      <li v-for="tag in registry.tags" :key="tag.id">
        <EditableNameRow
          :name="tag.name"
          :editable="boards.isOwner"
          :maxlength="50"
          @rename="(n) => run(() => registry.renameTag(tag.id, n))"
          @remove="confirmDelete(`il tag ${tag.name}`, () => registry.deleteTag(tag.id))"
        />
      </li>
    </ul>
    <form v-if="boards.isOwner" class="add" @submit.prevent="addTag">
      <InputText v-model="name" placeholder="Nuovo tag" maxlength="50" data-testid="new-tag-name" />
      <Button type="submit" icon="pi pi-plus" aria-label="Aggiungi" :disabled="!name.trim()" />
    </form>
    <Message v-if="error" severity="error">{{ error }}</Message>
  </div>
</template>

<style scoped>
.hint {
  color: var(--p-text-muted-color);
}

.list {
  list-style: none;
  padding: 0;
}

.add {
  display: flex;
  gap: 0.5rem;
}
</style>
