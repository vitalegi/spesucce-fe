<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import EditableNameRow from './EditableNameRow.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { useRegistryActions } from '@/composables/useRegistryActions'
import { formatMoney } from '@/composables/format'
import type { Account } from '@/types/api'

const boards = useBoardsStore()
const registry = useRegistryStore()
const { error, run, confirmDelete } = useRegistryActions()

const name = ref('')
const initialBalance = ref<number | null>(null)

async function addAccount() {
  if (!name.value.trim()) return
  const ok = await run(() =>
    registry.createAccount({ name: name.value.trim(), initialBalance: initialBalance.value }),
  )
  if (ok) {
    name.value = ''
    initialBalance.value = null
  }
}

function rename(account: Account, newName: string) {
  void run(() =>
    registry.updateAccount(account.id, { name: newName, initialBalance: account.initialBalance }),
  )
}

function toggleFavourite(account: Account) {
  const next = registry.favouriteAccountId === account.id ? null : account.id
  void run(() => registry.setFavourite(next))
}

defineExpose({ addAccount })
</script>

<template>
  <div data-testid="accounts-panel">
    <p class="hint">
      Un account può essere un conto (board personali) o una persona (board condivise). La stella
      indica il tuo account preferito, proposto quando inserisci un movimento.
    </p>
    <ul class="list">
      <li v-for="account in registry.accounts" :key="account.id">
        <EditableNameRow
          :name="account.name"
          :editable="boards.isOwner"
          @rename="(n) => rename(account, n)"
          @remove="
            confirmDelete(`l'account ${account.name}`, () => registry.deleteAccount(account.id))
          "
        >
          <span class="meta"
            >saldo iniziale
            {{ formatMoney(account.initialBalance, boards.currentBoard?.currency) }}</span
          >
          <Button
            :icon="registry.favouriteAccountId === account.id ? 'pi pi-star-fill' : 'pi pi-star'"
            :aria-label="
              registry.favouriteAccountId === account.id
                ? 'Togli preferito'
                : 'Imposta come preferito'
            "
            text
            size="small"
            data-testid="favourite-toggle"
            @click="toggleFavourite(account)"
          />
        </EditableNameRow>
      </li>
    </ul>

    <form v-if="boards.isOwner" class="add" @submit.prevent="addAccount">
      <InputText
        v-model="name"
        placeholder="Nuovo account"
        maxlength="100"
        data-testid="new-account-name"
      />
      <InputNumber
        v-model="initialBalance"
        placeholder="Saldo iniziale"
        mode="decimal"
        :min-fraction-digits="2"
        :max-fraction-digits="2"
        locale="it-IT"
        aria-label="Saldo iniziale"
      />
      <Button type="submit" label="Aggiungi" icon="pi pi-plus" :disabled="!name.trim()" />
    </form>
    <Message v-if="error" severity="error">{{ error }}</Message>
  </div>
</template>

<style scoped>
.hint,
.meta {
  color: var(--p-text-muted-color);
}

.list {
  list-style: none;
  padding: 0;
}

.add {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0;
}
</style>
