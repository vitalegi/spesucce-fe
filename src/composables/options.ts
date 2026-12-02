/**
 * Voci per USelect/USelectMenu ridotte a `{ id, name }`: i campi delle anagrafiche come `type` delle categorie
 * hanno un significato speciale per Nuxt UI (separatori, etichette di gruppo) e non vanno passati.
 */
export function toOptions<T extends { id: number; name: string }>(list: readonly T[]) {
  return list.map(({ id, name }) => ({ id, name }))
}
