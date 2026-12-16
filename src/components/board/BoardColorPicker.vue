<script setup lang="ts">
import { computed, ref } from 'vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { boardsApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'
import { errorMessage } from '@/composables/errors'
import { BOARD_COLORS } from './boardColors'
import type { BoardColor } from '@/types/api'

/** Colore personale della board (solo per l'utente corrente): salvato subito al clic. */
const props = defineProps<{ boardId: number }>()

const store = useBoardsStore()
const current = computed(() => store.currentBoard?.color ?? null)
const saving = ref(false)
const error = ref<string | null>(null)

async function pick(color: BoardColor | null) {
  if (saving.value || color === current.value) return
  saving.value = true
  error.value = null
  try {
    store.upsert(await boardsApi.updateColor(props.boardId, color))
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <fieldset class="color-picker" data-testid="board-color">
    <legend>Colore (solo per te)</legend>
    <p class="meta">Tinge la barra in alto, per riconoscere la board a colpo d'occhio.</p>
    <div class="swatches">
      <button
        type="button"
        class="swatch none"
        aria-label="Nessun colore"
        title="Nessun colore"
        :aria-pressed="current === null"
        :disabled="saving"
        data-testid="color-swatch"
        @click="pick(null)"
      >
        <UIcon name="i-lucide-ban" class="size-4" />
      </button>
      <button
        v-for="c in BOARD_COLORS"
        :key="c.value"
        type="button"
        :class="['swatch', c.dot]"
        :aria-label="c.label"
        :title="c.label"
        :aria-pressed="current === c.value"
        :disabled="saving"
        data-testid="color-swatch"
        @click="pick(c.value)"
      />
    </div>
    <AppMessage v-if="error" severity="error" data-testid="color-error">{{ error }}</AppMessage>
  </fieldset>
</template>

<style scoped>
.color-picker {
  margin: 1.5rem 0 0;
  padding: 0;
  border: none;
}

.meta {
  color: var(--ui-text-muted);
  margin: 0.25rem 0 0.5rem;
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.swatch {
  width: 2rem;
  height: 2rem;
  border-radius: 9999px;
  border: 2px solid transparent;
  cursor: pointer;
  outline-offset: 2px;
}

.swatch.none {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--ui-bg-elevated);
  color: var(--ui-text-muted);
  border-color: var(--ui-border);
}

.swatch[aria-pressed='true'] {
  outline: 2px solid var(--ui-text);
}

.swatch:disabled {
  cursor: progress;
}
</style>
