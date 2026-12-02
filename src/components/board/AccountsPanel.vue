<script setup lang="ts">
import AppTag from '@/components/common/AppTag.vue'
import AppMessage from '@/components/common/AppMessage.vue'
import { ref } from 'vue'
import DateField from '@/components/common/DateField.vue'
import DecimalInput from '@/components/common/DecimalInput.vue'
import EditableNameRow from './EditableNameRow.vue'
import { useBoardsStore } from '@/stores/boards'
import { useRegistryStore } from '@/stores/registry'
import { useRegistryActions } from '@/composables/useRegistryActions'
import { formatDate, formatMoney, toIsoDate } from '@/composables/format'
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

/** Chiusura in corso: data di chiusura (inclusa), di default oggi. */
const closing = ref<{ account: Account; date: Date | null } | null>(null)

function startClose(account: Account) {
  const today = new Date()
  closing.value = {
    account,
    date: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
  }
}

async function confirmClose() {
  if (!closing.value) return
  const { account, date } = closing.value
  if (!date) return
  if (await run(() => registry.closeAccount(account.id, toIsoDate(date)))) closing.value = null
}

defineExpose({ addAccount, closing, confirmClose })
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
          <AppTag
            v-if="account.closedAt"
            severity="secondary"
            :value="`chiuso dal ${formatDate(account.closedAt)}`"
          />
          <UButton
            v-else
            :icon="'i-lucide-star'"
            :color="registry.favouriteAccountId === account.id ? 'warning' : 'neutral'"
            :ui="{ leadingIcon: registry.favouriteAccountId === account.id ? 'fill-current' : '' }"
            class="icon-btn"
            :aria-label="
              registry.favouriteAccountId === account.id
                ? 'Togli preferito'
                : 'Imposta come preferito'
            "
            variant="ghost"
            size="sm"
            data-testid="favourite-toggle"
            @click="toggleFavourite(account)"
          />
          <template v-if="boards.isOwner">
            <UButton
              v-if="account.closedAt"
              label="Riapri"
              icon="i-lucide-rotate-ccw"
              variant="ghost"
              size="sm"
              data-testid="reopen-account"
              @click="run(() => registry.reopenAccount(account.id))"
            />
            <UButton
              v-else
              label="Chiudi"
              icon="i-lucide-lock"
              variant="ghost"
              size="sm"
              color="neutral"
              data-testid="close-account"
              @click="startClose(account)"
            />
          </template>
        </EditableNameRow>
      </li>
    </ul>

    <form v-if="boards.isOwner" class="add" @submit.prevent="addAccount">
      <UInput
        v-model="name"
        placeholder="Nuovo account"
        maxlength="100"
        data-testid="new-account-name"
      />
      <DecimalInput
        v-model="initialBalance"
        placeholder="Saldo iniziale"
        aria-label="Saldo iniziale"
      />
      <UButton type="submit" label="Aggiungi" icon="i-lucide-plus" :disabled="!name.trim()" />
    </form>
    <AppMessage v-if="error" severity="error">{{ error }}</AppMessage>

    <UModal
      :open="closing !== null"
      :title="`Chiudere l'account ${closing?.account.name ?? ''}?`"
      :ui="{ footer: 'justify-end' }"
      @update:open="(v: boolean) => !v && (closing = null)"
    >
      <template #body>
        <p class="hint">
          Dal giorno successivo non sarà più proposto per nuovi movimenti, trasferimenti e
          ricorrenze, e la sua linea nel grafico dei saldi si fermerà. Lo storico resta.
        </p>
        <label v-if="closing" class="field">
          <span>Data di chiusura</span>
          <DateField v-model="closing.date" required aria-label="Data di chiusura" />
        </label>
      </template>
      <template #footer>
        <UButton label="Annulla" color="neutral" variant="outline" @click="closing = null" />
        <UButton
          label="Chiudi account"
          icon="i-lucide-lock"
          :disabled="!closing?.date"
          data-testid="confirm-close"
          @click="confirmClose"
        />
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.hint,
.meta {
  color: var(--ui-text-muted);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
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
