<script setup lang="ts">
import Button from 'primevue/button'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <section class="centered" data-testid="session-expired-view">
    <h1>Sessione scaduta</h1>
    <p>La tua sessione non è più valida. Accedi di nuovo per continuare.</p>
    <Button label="Accedi" icon="pi pi-sign-in" @click="auth.login()" />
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
