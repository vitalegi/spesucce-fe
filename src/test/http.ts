import { vi, type Mock } from 'vitest'

/** Risposta HTTP finta con i soli campi usati dall'app. */
export function fakeResponse(status: number, body: unknown = {}): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  } as unknown as Response
}

/** Sostituisce fetch globale con un mock tipizzato (ripristinato da vi.unstubAllGlobals). */
export function stubFetch(): Mock<typeof fetch> {
  const fn = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fn)
  return fn
}

/** Chiamate fatte a fetch verso un URL. */
export function callsTo(fn: Mock<typeof fetch>, url: string) {
  return fn.mock.calls.filter(([target]) => target === url)
}
