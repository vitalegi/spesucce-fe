// Logica pura sulle versioni, condivisa (identica) tra gli script di spesucce-be e spesucce-fe.

/** Qualificatori di versioni non definitive (pre-release, snapshot, milestone, CR...). */
const UNSTABLE =
  /(^|[.\-+_])(alpha|beta|rc|cr|m|milestone|snapshot|preview|next|dev|canary|nightly|edge|ea|pre|insiders)\d*([.\-+_]|$)/i

/** Versione definitiva: inizia con una cifra e non ha qualificatori di pre-release. */
export function isStable(version) {
  return /^\d/.test(version) && !UNSTABLE.test(version)
}

const numbers = (version) => (version.match(/\d+/g) ?? []).map(Number)

/** Confronto numerico parte per parte (3.10.0 > 3.9.0); a parita' di prefisso vince la versione piu' lunga. */
export function compareVersions(a, b) {
  const x = numbers(a)
  const y = numbers(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? -1) - (y[i] ?? -1)
    if (diff !== 0) return diff
  }
  return 0
}

/** Linea di compatibilita': la major, oppure 0.<minor> per le librerie 0.x (come il caret di npm). */
function compatibilityLine(version) {
  const [major = 0, minor = 0] = numbers(version)
  return major === 0 ? `0.${minor}` : String(major)
}

/**
 * Tra le versioni disponibili: `update` = la piu' recente stabile nella stessa linea di compatibilita' (patch/minor),
 * `major` = la piu' recente stabile di una linea successiva (salto di major, da confermare a mano).
 */
export function pickUpdates(current, available) {
  const line = compatibilityLine(current)
  const newer = available
    .filter(isStable)
    .filter((v) => compareVersions(v, current) > 0)
    .sort(compareVersions)
  const sameLine = newer.filter((v) => compatibilityLine(v) === line)
  const otherLines = newer.filter((v) => compatibilityLine(v) !== line)
  return { update: sameLine.at(-1) ?? null, major: otherLines.at(-1) ?? null }
}
