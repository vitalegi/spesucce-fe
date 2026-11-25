<script setup lang="ts">
import { useBoardsStore } from '@/stores/boards'

const store = useBoardsStore()
</script>

<template>
  <section data-testid="board-settings-view">
    <h1>Impostazioni · {{ store.currentBoard?.name }}</h1>
  </section>
</template>
