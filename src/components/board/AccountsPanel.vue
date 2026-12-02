<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Dialog from 'primevue/dialog'
import DatePicker from 'primevue/datepicker'
import Tag from 'primevue/tag'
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
const closing = ref<{ account: Account; date: Date } | null>(null)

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
          <Tag
            v-if="account.closedAt"
            severity="secondary"
            :value="`chiuso dal ${formatDate(account.closedAt)}`"
          />
          <Button
            v-else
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
          <template v-if="boards.isOwner">
            <Button
              v-if="account.closedAt"
              label="Riapri"
              icon="pi pi-replay"
              text
              size="small"
              data-testid="reopen-account"
              @click="run(() => registry.reopenAccount(account.id))"
            />
            <Button
              v-else
              label="Chiudi"
              icon="pi pi-lock"
              text
              size="small"
              severity="secondary"
              data-testid="close-account"
              @click="startClose(account)"
            />
          </template>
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

    <Dialog
      :visible="closing !== null"
      modal
      :header="`Chiudere l'account ${closing?.account.name ?? ''}?`"
      :style="{ width: '24rem' }"
      @update:visible="(v) => !v && (closing = null)"
    >
      <p class="hint">
        Dal giorno successivo non sarà più proposto per nuovi movimenti, trasferimenti e ricorrenze,
        e la sua linea nel grafico dei saldi si fermerà. Lo storico resta.
      </p>
      <label v-if="closing" class="field">
        <span>Data di chiusura</span>
        <DatePicker
          v-model="closing.date"
          date-format="dd/mm/yy"
          show-icon
          aria-label="Data di chiusura"
        />
      </label>
      <template #footer>
        <Button label="Annulla" severity="secondary" outlined @click="closing = null" />
        <Button
          label="Chiudi account"
          icon="pi pi-lock"
          :disabled="!closing?.date"
          data-testid="confirm-close"
          @click="confirmClose"
        />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.hint,
.meta {
  color: var(--p-text-muted-color);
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
