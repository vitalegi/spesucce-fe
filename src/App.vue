<script setup lang="ts">
import Menubar from 'primevue/menubar'
import Button from 'primevue/button'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <Menubar>
    <template #start>
      <RouterLink to="/" class="app-title" data-testid="app-title">Spesucce</RouterLink>
    </template>
    <template #end>
      <Button
        v-if="auth.isAuthenticated"
        label="Esci"
        icon="pi pi-sign-out"
        severity="secondary"
        text
        data-testid="logout"
        @click="auth.logout()"
      />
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
  color: inherit;
  text-decoration: none;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}
</style>
