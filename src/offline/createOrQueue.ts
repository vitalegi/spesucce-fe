import { isNetworkError, online, setOnline } from './network'
import { useOfflineQueue, type QueuedKind, type QueuedOperation } from '@/stores/offlineQueue'

/**
 * Salvataggio di una nuova operazione con la coda offline (FE-19): senza rete va in coda senza tentare il backend;
 * se la rete cade durante l'invio va in coda lo stesso; un rifiuto del backend arriva al form come sempre.
 * Con `queuedId` si sta correggendo un'operazione gia' in coda: inviata esce dalla coda, offline viene aggiornata.
 */
export async function createOrQueue<K extends QueuedKind>(
  kind: K,
  boardId: number,
  request: QueuedOperation<K>['request'],
  create: () => Promise<unknown>,
  queuedId?: string,
): Promise<'sent' | 'queued'> {
  const queue = useOfflineQueue()
  const keep = () => {
    if (queuedId) queue.update(queuedId, request)
    else queue.enqueue(kind, boardId, request)
    return 'queued' as const
  }
  if (!online.value) return keep()
  try {
    await create()
  } catch (e) {
    if (!isNetworkError(e)) throw e
    setOnline(false)
    return keep()
  }
  if (queuedId) queue.discard(queuedId)
  return 'sent'
}
