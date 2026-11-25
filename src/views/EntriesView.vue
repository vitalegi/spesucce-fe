<script setup lang="ts">
import { useBoardsStore } from '@/stores/boards'

const store = useBoardsStore()
</script>

<template>
  <section data-testid="entries-view">
    <h1>Movimenti · {{ store.currentBoard?.name }}</h1>
  </section>
</template>
