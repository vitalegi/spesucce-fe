<script setup lang="ts">
import Button from 'primevue/button'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <section class="centered" data-testid="home-view">
    <h1>Spesucce</h1>
    <p>Spese personali e condivise.</p>
    <p v-if="auth.isAuthenticated && auth.user">Ciao {{ auth.user.username ?? auth.user.sub }}!</p>
    <Button
      v-else-if="!auth.isAuthenticated"
      label="Accedi"
      icon="pi pi-sign-in"
      @click="auth.login()"
    />
  </section>
</template>

<style scoped>
.centered {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding-top: 3rem;
  text-align: center;
}
</style>
