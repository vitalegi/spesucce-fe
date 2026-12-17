import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ApiError } from '@vitalegi/api-client'
import { entriesApi } from '@/api/entries'
import { transfersApi } from '@/api/transfers'
import { recurrencesApi } from '@/api/recurrences'
import { transferRecurrencesApi } from '@/api/transferRecurrences'
import { errorMessage } from '@/composables/errors'
import { isNetworkError, setOnline } from '@/offline/network'
import { readJson, userKey, writeJson } from '@/offline/storage'
import type {
  EntryRequest,
  RecurrenceRequest,
  TransferRecurrenceRequest,
  TransferRequest,
} from '@/types/api'

export type QueuedKind = 'entry' | 'transfer' | 'recurrence' | 'transferRecurrence'

interface RequestOf {
  entry: EntryRequest
  transfer: TransferRequest
  recurrence: RecurrenceRequest
  transferRecurrence: TransferRecurrenceRequest
}

/** Operazione creata offline e non ancora accettata dal backend. */
export interface QueuedOperation<K extends QueuedKind = QueuedKind> {
  id: string
  kind: K
  boardId: number
  request: RequestOf[K]
  createdAt: string
  /** pending: da inviare; error: rifiutata dal backend, da correggere o scartare */
  status: 'pending' | 'error'
  error: string | null
}

const STORAGE_NAME = 'queue'

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function send(item: QueuedOperation): Promise<unknown> {
  switch (item.kind) {
    case 'entry':
      return entriesApi.create(item.boardId, item.request as EntryRequest)
    case 'transfer':
      return transfersApi.create(item.boardId, item.request as TransferRequest)
    case 'recurrence':
      return recurrencesApi.create(item.boardId, item.request as RecurrenceRequest)
    case 'transferRecurrence':
      return transferRecurrencesApi.create(item.boardId, item.request as TransferRecurrenceRequest)
  }
}

/**
 * Coda delle nuove operazioni (movimenti, trasferimenti, ricorrenze di movimenti e di trasferimenti) salvate senza rete, persistita per utente in
 * localStorage. Si invia in ordine al ritorno della rete: quelle rifiutate dal backend restano in coda con il motivo,
 * un nuovo errore di rete ferma l'invio lasciando tutto com'era.
 */
export const useOfflineQueue = defineStore('offlineQueue', () => {
  const items = ref<QueuedOperation[]>(load())
  const syncing = ref(false)
  /** cambia a ogni invio riuscito: le viste lo osservano per ricaricare gli elenchi */
  const lastSyncAt = ref<number | null>(null)

  /** operazioni in coda (da inviare o rifiutate) */
  const pendingCount = computed(() => items.value.length)
  /** operazioni che il prossimo invio prova a mandare */
  const toSendCount = computed(() => items.value.filter((i) => i.status === 'pending').length)

  function load(): QueuedOperation[] {
    const key = userKey(STORAGE_NAME)
    return (key ? readJson<QueuedOperation[]>(key) : undefined) ?? []
  }

  function persist() {
    const key = userKey(STORAGE_NAME)
    if (key) writeJson(key, items.value)
  }

  /** Ricarica la coda dell'utente ricordato (es. dopo il login di un altro utente). */
  function reload() {
    items.value = load()
  }

  function enqueue<K extends QueuedKind>(kind: K, boardId: number, request: RequestOf[K]) {
    const item: QueuedOperation<K> = {
      id: newId(),
      kind,
      boardId,
      request,
      createdAt: new Date().toISOString(),
      status: 'pending',
      error: null,
    }
    items.value = [...items.value, item as QueuedOperation]
    persist()
    return item
  }

  /** Correzione di un'operazione in coda: torna da inviare. */
  function update(id: string, request: QueuedOperation['request']) {
    items.value = items.value.map((i) =>
      i.id === id ? { ...i, request, status: 'pending' as const, error: null } : i,
    )
    persist()
  }

  function discard(id: string) {
    items.value = items.value.filter((i) => i.id !== id)
    persist()
  }

  function forBoard<K extends QueuedKind>(boardId: number, kind: K): QueuedOperation<K>[] {
    return items.value.filter(
      (i): i is QueuedOperation<K> => i.boardId === boardId && i.kind === kind,
    )
  }

  /** Invia in ordine le operazioni da inviare; restituisce quante sono andate e quante sono state rifiutate. */
  async function sync(): Promise<{ sent: number; failed: number }> {
    if (syncing.value) return { sent: 0, failed: 0 }
    syncing.value = true
    let sent = 0
    let failed = 0
    try {
      for (const item of items.value.filter((i) => i.status === 'pending')) {
        try {
          await send(item)
          items.value = items.value.filter((i) => i.id !== item.id)
          sent++
        } catch (e) {
          if (isNetworkError(e)) {
            setOnline(false)
            break
          }
          if (!(e instanceof ApiError)) break // es. sessione scaduta: si riprova dopo il login
          items.value = items.value.map((i) =>
            i.id === item.id ? { ...i, status: 'error' as const, error: errorMessage(e) } : i,
          )
          failed++
        } finally {
          persist()
        }
      }
    } finally {
      syncing.value = false
      if (sent > 0) lastSyncAt.value = Date.now()
    }
    return { sent, failed }
  }

  return {
    items,
    syncing,
    lastSyncAt,
    pendingCount,
    toSendCount,
    reload,
    enqueue,
    update,
    discard,
    forBoard,
    sync,
  }
})
