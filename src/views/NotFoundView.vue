<script setup lang="ts">
import Button from 'primevue/button'
</script>

<template>
  <section data-testid="not-found-view">
    <h1>Pagina non trovata</h1>
    <RouterLink to="/" custom v-slot="{ navigate }">
      <Button label="Torna alla home" @click="navigate" />
    </RouterLink>
  </section>
</template>
