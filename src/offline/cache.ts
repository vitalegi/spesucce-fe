import { isNetworkError, setOnline } from './network'
import { readJson, removeKey, userKey, writeJson } from './storage'

/** Risposte GET tenute per l'uso offline: le piu' recenti, per non riempire localStorage. */
const MAX_ENTRIES = 60

type CacheIndex = string[]

/**
 * GET con copia per l'uso offline: a ogni risposta riuscita salva l'ultima versione; senza rete restituisce quella,
 * in sola lettura. Gli errori del backend (4xx/5xx) non usano la copia: il dato potrebbe non esistere piu'.
 */
export async function cachedGet<T>(path: string, fetcher: () => Promise<T>): Promise<T> {
  try {
    const data = await fetcher()
    setOnline(true)
    store(path, data)
    return data
  } catch (error) {
    if (!isNetworkError(error)) throw error
    setOnline(false)
    const key = userKey(`cache.${path}`)
    const cached = key ? readJson<T>(key) : undefined
    if (cached === undefined) throw error
    return cached
  }
}

function store(path: string, data: unknown) {
  const key = userKey(`cache.${path}`)
  const indexKey = userKey('cache-index')
  if (!key || !indexKey) return
  const index = (readJson<CacheIndex>(indexKey) ?? []).filter((p) => p !== path)
  index.push(path)
  while (index.length > MAX_ENTRIES) {
    const oldest = index.shift()!
    const oldKey = userKey(`cache.${oldest}`)
    if (oldKey) removeKey(oldKey)
  }
  writeJson(key, data)
  writeJson(indexKey, index)
}
