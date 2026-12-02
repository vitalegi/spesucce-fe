<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import Checkbox from 'primevue/checkbox'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'
import { CURRENCIES } from '@/constants'

const store = useBoardsStore()
const router = useRouter()

const name = ref('')
const currency = ref('EUR')
/** obiettivi: funzionalita' opzionale, proposta attiva */
const goals = ref(true)
const saving = ref(false)
const error = ref<string | null>(null)

async function create() {
  if (!name.value.trim()) return
  saving.value = true
  error.value = null
  try {
    const board = await boardsApi.create({
      name: name.value.trim(),
      currency: currency.value,
      features: { goals: goals.value },
    })
    store.upsert(board)
    store.select(board.id)
    name.value = ''
    await router.push({ name: 'entries', params: { boardId: board.id } })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section data-testid="boards-view" class="boards">
    <h1>Le tue board</h1>

    <p v-if="store.boards.length === 0">Non hai ancora nessuna board: creane una qui sotto.</p>
    <ul class="board-list">
      <li v-for="board in store.boards" :key="board.id">
        <RouterLink :to="{ name: 'entries', params: { boardId: board.id } }">{{
          board.name
        }}</RouterLink>
        <span class="meta">{{ board.currency }}</span>
        <Tag
          :value="board.role === 'OWNER' ? 'Owner' : 'Membro'"
          :severity="board.role === 'OWNER' ? 'success' : 'secondary'"
        />
      </li>
    </ul>

    <h2>Nuova board</h2>
    <form class="new-board" @submit.prevent="create">
      <InputText
        v-model="name"
        placeholder="Nome (es. Casa)"
        aria-label="Nome della board"
        data-testid="new-board-name"
        maxlength="100"
      />
      <Select v-model="currency" :options="CURRENCIES" aria-label="Valuta" />
      <fieldset class="features">
        <legend>Funzionalità</legend>
        <span class="meta">Movimenti, ricorrenze e trasferimenti: sempre attivi</span>
        <label data-testid="feature-goals">
          <Checkbox v-model="goals" binary input-id="new-board-goals" />
          Obiettivi (ripartizione delle uscite tra gli account)
        </label>
      </fieldset>
      <Button
        type="submit"
        label="Crea"
        icon="pi pi-plus"
        :loading="saving"
        :disabled="!name.trim()"
      />
    </form>
    <Message v-if="error" severity="error">{{ error }}</Message>
  </section>
</template>

<style scoped>
.features {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex-basis: 100%;
  border: none;
  padding: 0;
  margin: 0;
}

.features label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.board-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.board-list li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.meta {
  color: var(--p-text-muted-color);
}

.new-board {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
</style>
