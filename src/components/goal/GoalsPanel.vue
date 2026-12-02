<script setup lang="ts">
import AppMessage from '@/components/common/AppMessage.vue'
import { onMounted, ref } from 'vue'
import { useConfirm } from '@/composables/confirm'
import GoalFormDialog from './GoalFormDialog.vue'
import { goalsApi } from '@/api/goals'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { errorMessage } from '@/composables/errors'
import { formatDate } from '@/composables/format'
import type { Goal, GoalRequest } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()
const confirm = useConfirm()

const goals = ref<Goal[]>([])
const error = ref<string | null>(null)
const dialogVisible = ref(false)
const editing = ref<Goal | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)

async function load() {
  if (boards.currentBoardId === null) return
  try {
    goals.value = await goalsApi.list(boards.currentBoardId)
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)

const scopeLabel = (goal: Goal) =>
  goal.categoryId === null ? 'Tutte le uscite' : registry.categoryName(goal.categoryId)
const validity = (goal: Goal) =>
  goal.validFrom === null
    ? 'Sempre'
    : `${formatDate(goal.validFrom)} – ${formatDate(goal.validTo!)}`
const shares = (goal: Goal) =>
  goal.shares
    .filter((s) => s.percentage > 0)
    .map(
      (s) =>
        `${registry.accountName(s.accountId)} ${s.percentage.toLocaleString('it-IT', { maximumFractionDigits: 6 })}%`,
    )
    .join(' · ')

function open(goal: Goal | null) {
  editing.value = goal
  saveError.value = null
  dialogVisible.value = true
}

async function save(request: GoalRequest) {
  if (boards.currentBoardId === null) return
  saving.value = true
  saveError.value = null
  try {
    if (editing.value) await goalsApi.update(boards.currentBoardId, editing.value.id, request)
    else await goalsApi.create(boards.currentBoardId, request)
    dialogVisible.value = false
    await load()
  } catch (e) {
    saveError.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

async function remove(goal: Goal) {
  if (boards.currentBoardId === null) return
  try {
    await goalsApi.remove(boards.currentBoardId, goal.id)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function askRemove(goal: Goal) {
  confirm.require({
    header: "Eliminare l'obiettivo?",
    message: `${scopeLabel(goal)} · ${validity(goal)}`,
    acceptLabel: 'Elimina',
    danger: true,
    accept: () => void remove(goal),
  })
}

defineExpose({ save, remove, load })
</script>

<template>
  <div class="header">
    <h2>Definizione</h2>
    <UButton
      v-if="boards.isOwner"
      label="Nuovo obiettivo"
      icon="i-lucide-plus"
      size="sm"
      data-testid="new-goal"
      @click="open(null)"
    />
  </div>
  <p class="hint">
    Precedenza per una data: obiettivo della categoria con date, poi quello della categoria senza
    date, poi quello globale con date, infine quello globale senza date.
  </p>
  <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>
  <p v-if="goals.length === 0" class="hint">Nessun obiettivo definito.</p>
  <ul class="goals">
    <li v-for="goal in goals" :key="goal.id" class="goal" data-testid="goal-row">
      <div>
        <strong>{{ scopeLabel(goal) }}</strong>
        <span class="validity">{{ validity(goal) }}</span>
        <div class="shares">{{ shares(goal) }}</div>
      </div>
      <div v-if="boards.isOwner" class="row-actions">
        <UButton
          icon="i-lucide-pencil"
          variant="ghost"
          size="sm"
          aria-label="Modifica obiettivo"
          @click="open(goal)"
        />
        <UButton
          icon="i-lucide-trash-2"
          variant="ghost"
          size="sm"
          color="error"
          aria-label="Elimina obiettivo"
          @click="askRemove(goal)"
        />
      </div>
    </li>
  </ul>
  <GoalFormDialog
    v-model:visible="dialogVisible"
    :goal="editing"
    :saving="saving"
    :error="saveError"
    @submit="save"
  />
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.hint {
  color: var(--ui-text-muted);
  font-size: 0.9rem;
}

.goals {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.goal {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
}

.validity {
  margin-left: 0.5rem;
  color: var(--ui-text-muted);
}

.shares {
  font-size: 0.9rem;
}

.row-actions {
  display: flex;
}
</style>
