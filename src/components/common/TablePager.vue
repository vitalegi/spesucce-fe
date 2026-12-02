<script setup lang="ts">
import { computed } from 'vue'
import type { PageEvent } from './table'

/** Paginazione lato server sotto una tabella: pagine e righe per pagina. */
const props = defineProps<{
  first: number
  rows: number
  total: number
  rowsPerPageOptions?: number[]
}>()
const emit = defineEmits<{ page: [event: PageEvent] }>()

const page = computed(() => Math.floor(props.first / props.rows) + 1)
const options = computed(() => props.rowsPerPageOptions ?? [25, 50, 100, 200])

function goTo(next: number) {
  emit('page', { first: (next - 1) * props.rows, rows: props.rows })
}

function setRows(rows: number) {
  emit('page', { first: 0, rows })
}
</script>

<template>
  <div class="pager">
    <UPagination
      :page="page"
      :items-per-page="rows"
      :total="total"
      :sibling-count="1"
      show-edges
      size="sm"
      @update:page="goTo"
    />
    <USelect
      :model-value="rows"
      :items="options"
      size="sm"
      aria-label="Righe per pagina"
      class="w-20"
      @update:model-value="(v: number) => setRows(v)"
    />
  </div>
</template>

<style scoped>
.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin: 0.75rem 0;
}
</style>
