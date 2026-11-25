<script setup lang="ts">
import { reactive } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import EditableNameRow from './EditableNameRow.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { useRegistryActions } from '@/composables/useRegistryActions'
import type { CategoryType } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()
const { error, run, confirmDelete } = useRegistryActions()

const sections: { type: CategoryType; title: string }[] = [
  { type: 'EXPENSE', title: 'Uscite' },
  { type: 'INCOME', title: 'Entrate' },
]
const drafts = reactive<Record<CategoryType, string>>({ EXPENSE: '', INCOME: '' })

async function addCategory(type: CategoryType) {
  const name = drafts[type].trim()
  if (!name) return
  if (await run(() => registry.createCategory(name, type))) drafts[type] = ''
}

defineExpose({ addCategory })
</script>

<template>
  <div class="sections" data-testid="categories-panel">
    <section
      v-for="section in sections"
      :key="section.type"
      :data-testid="`categories-${section.type}`"
    >
      <h3>{{ section.title }}</h3>
      <ul class="list">
        <li v-for="category in registry.categoriesByType(section.type)" :key="category.id">
          <EditableNameRow
            :name="category.name"
            :editable="boards.isOwner"
            @rename="(n) => run(() => registry.renameCategory(category.id, n))"
            @remove="
              confirmDelete(`la categoria ${category.name}`, () =>
                registry.deleteCategory(category.id),
              )
            "
          />
        </li>
      </ul>
      <form v-if="boards.isOwner" class="add" @submit.prevent="addCategory(section.type)">
        <InputText
          v-model="drafts[section.type]"
          :placeholder="`Nuova categoria di ${section.title.toLowerCase()}`"
          maxlength="100"
          :data-testid="`new-category-${section.type}`"
        />
        <Button
          type="submit"
          icon="pi pi-plus"
          aria-label="Aggiungi"
          :disabled="!drafts[section.type].trim()"
        />
      </form>
    </section>
  </div>
  <Message v-if="error" severity="error">{{ error }}</Message>
</template>

<style scoped>
.sections {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  gap: 1.5rem;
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
