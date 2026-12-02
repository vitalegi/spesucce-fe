<script setup lang="ts"></script>

<template>
  <section data-testid="not-found-view">
    <h1>Pagina non trovata</h1>
    <RouterLink to="/" custom v-slot="{ navigate }">
      <UButton label="Torna alla home" @click="navigate" />
    </RouterLink>
  </section>
</template>
