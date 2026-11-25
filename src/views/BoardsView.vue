<script setup lang="ts">
import { useBoardsStore } from '@/stores/boards'

const store = useBoardsStore()
</script>

<template>
  <section data-testid="boards-view">
    <h1>Le tue board</h1>
    <ul>
      <li v-for="board in store.boards" :key="board.id">
        <RouterLink :to="{ name: 'entries', params: { boardId: board.id } }">{{
          board.name
        }}</RouterLink>
      </li>
    </ul>
  </section>
</template>
