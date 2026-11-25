<script setup lang="ts">
import Menubar from 'primevue/menubar'
</script>

<template>
  <Menubar>
    <template #start>
      <span class="app-title" data-testid="app-title">Spesucce</span>
    </template>
  </Menubar>

  <main class="container">
    <RouterView />
  </main>
</template>

<style scoped>
.app-title {
  font-weight: 700;
  font-size: 1.15rem;
  padding: 0 0.5rem;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}
</style>
