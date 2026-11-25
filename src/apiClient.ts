import { useAuthStore } from './stores/auth'
import router from './router'

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(`Errore API: ${status}`)
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  skipAuth?: boolean
  /** serializzato in JSON */
  body?: unknown
  /** inviato cosi' com'e' come text/plain (es. CSV da importare) */
  text?: string
}

async function goToSessionExpired() {
  useAuthStore().expireSession()
  await router.push({ name: 'session-expired' })
}

/** fetch verso il backend con autenticazione e un tentativo di refresh su 401. */
export async function apiFetch(url: string, options: RequestOptions = {}): Promise<Response> {
  const auth = useAuthStore()
  const { skipAuth, body, text, ...init } = options

  const doFetch = () => {
    const headers = new Headers(init.headers)
    if (!skipAuth) {
      for (const [name, value] of Object.entries(auth.authHeaders())) headers.set(name, value)
    }
    let payload: BodyInit | undefined
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json')
      payload = JSON.stringify(body)
    } else if (text !== undefined) {
      headers.set('Content-Type', 'text/plain; charset=UTF-8')
      payload = text
    }
    return fetch(url, { ...init, headers, body: payload, credentials: 'include' })
  }

  let response = await doFetch()

  if (response.status === 401 && !skipAuth) {
    const refreshed = await auth.refresh()
    if (!refreshed) {
      await goToSessionExpired()
      throw new Error('Sessione scaduta')
    }
    response = await doFetch()
    if (response.status === 401) {
      // refresh riuscito ma l'API rifiuta comunque (utente disabilitato, permessi revocati)
      await goToSessionExpired()
      throw new Error('Sessione non valida')
    }
  }
  return response
}

/** Come apiFetch, ma serializza il body in JSON e deserializza la risposta; errori HTTP -> ApiError. */
export async function apiFetchJson<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const response = await apiFetch(url, options)
  if (!response.ok) {
    let body: unknown = null
    try {
      body = await response.json()
    } catch {
      body = null
    }
    throw new ApiError(response.status, body)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return response.json() as Promise<T>
}
