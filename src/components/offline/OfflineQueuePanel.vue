<script setup lang="ts">
import { computed } from 'vue'
import { useConfirm } from '@/composables/confirm'
import { formatDate, formatMoney } from '@/composables/format'
import { online } from '@/offline/network'
import { useAuthStore } from '@/stores/auth'
import { useBoardsStore } from '@/stores/boards'
import { useOfflineQueue, type QueuedKind, type QueuedOperation } from '@/stores/offlineQueue'
import { useRegistryStore } from '@/stores/registry'
import type {
  EntryRequest,
  RecurrenceRequest,
  TransferRecurrenceRequest,
  TransferRequest,
} from '@/types/api'

/**
 * Operazioni della board corrente salvate offline e non ancora accettate (FE-19), di un solo tipo: da inviare o
 * rifiutate dal backend (con il motivo). Si correggono riaprendo il form (evento `correct`) o si scartano.
 */
const props = defineProps<{ kind: QueuedKind }>()
const emit = defineEmits<{ correct: [item: QueuedOperation] }>()

const auth = useAuthStore()
const boards = useBoardsStore()
const registry = useRegistryStore()
const queue = useOfflineQueue()
const confirm = useConfirm()

const items = computed(() =>
  boards.currentBoardId === null ? [] : queue.forBoard(boards.currentBoardId, props.kind),
)
const money = (value: number) => formatMoney(value, boards.currentBoard?.currency)

/** Titolo, data e importo con il segno come negli elenchi. */
function describe(item: QueuedOperation) {
  if (item.kind === 'transfer' || item.kind === 'transferRecurrence') {
    const r = item.request as TransferRequest | TransferRecurrenceRequest
    return {
      title: `${registry.accountName(r.fromAccountId)} → ${registry.accountName(r.toAccountId)}`,
      date: 'date' in r ? r.date : r.startDate,
      amount: money(r.amount),
    }
  }
  const r = item.request as EntryRequest | RecurrenceRequest
  const sign = registry.categoryType(r.categoryId) === 'EXPENSE' ? -1 : 1
  return {
    title: r.description || registry.categoryName(r.categoryId),
    date: 'date' in r ? r.date : r.startDate,
    amount: money(sign * r.amount),
  }
}

function askDiscard(item: QueuedOperation) {
  confirm.require({
    header: 'Scartare questa operazione?',
    message: `${describe(item).title}: non verrà inviata.`,
    acceptLabel: 'Scarta',
    danger: true,
    accept: () => queue.discard(item.id),
  })
}
</script>

<template>
  <section v-if="items.length > 0" class="queue" data-testid="offline-queue">
    <div class="queue-header">
      <h2>Salvate sul dispositivo ({{ items.length }})</h2>
      <UButton
        v-if="online && auth.isAuthenticated"
        label="Invia ora"
        icon="i-lucide-cloud-upload"
        size="sm"
        variant="outline"
        :loading="queue.syncing"
        @click="queue.sync()"
      />
    </div>
    <ul>
      <li v-for="item in items" :key="item.id" data-testid="queued-item">
        <div class="main">
          <span class="title">{{ describe(item).title }}</span>
          <span class="amount">{{ describe(item).amount }}</span>
        </div>
        <div class="details">
          {{ formatDate(describe(item).date) }} ·
          <span v-if="item.status === 'error'" class="rejected">Rifiutato: {{ item.error }}</span>
          <span v-else>Da inviare</span>
        </div>
        <div class="actions">
          <UButton
            label="Correggi"
            icon="i-lucide-pencil"
            size="sm"
            variant="ghost"
            data-testid="queued-correct"
            @click="emit('correct', item)"
          />
          <UButton
            label="Scarta"
            icon="i-lucide-trash-2"
            size="sm"
            variant="ghost"
            color="error"
            data-testid="queued-discard"
            @click="askDiscard(item)"
          />
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.queue {
  margin-bottom: 1rem;
  padding: 0.5rem 0.75rem;
  border: 1px dashed var(--ui-warning);
  border-radius: 8px;
}

.queue-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.queue-header h2 {
  font-size: 1rem;
  margin: 0.25rem 0;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

li {
  padding: 0.5rem 0;
  border-top: 1px solid var(--ui-border);
}

.main {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  font-weight: 600;
}

.details {
  color: var(--ui-text-muted);
  font-size: 0.875rem;
}

.rejected {
  color: var(--ui-error);
}

.actions {
  display: flex;
  gap: 0.25rem;
}
</style>
