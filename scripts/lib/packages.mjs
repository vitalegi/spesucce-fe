// Specifiche di versione del package.json e risultati di pnpm audit.

/** "^4.6.1" -> {prefix: '^', version: '4.6.1'}; null per specifiche non semplici (workspace:, git, range, tag). */
export function parseSpec(spec) {
  const match = /^([\^~]?)(\d+\.\d+\.\d+)$/.exec(spec.trim())
  return match ? { prefix: match[1], version: match[2] } : null
}

/** Nuova specifica con lo stesso operatore di range dell'originale. */
export function formatSpec(parsed, version) {
  return `${parsed.prefix}${version}`
}

/** Chiavi "modulo advisory" delle vulnerabilita' HIGH o CRITICAL riportate da `pnpm audit --json`. */
export function auditKeys(audit) {
  const keys = new Set()
  for (const advisory of Object.values(audit.advisories ?? {})) {
    if (advisory.severity === 'high' || advisory.severity === 'critical') {
      keys.add(`${advisory.module_name} ${advisory.github_advisory_id ?? advisory.id}`)
    }
  }
  return keys
}

/** Vulnerabilita' presenti dopo l'aggiornamento e non prima. */
export function newVulnerabilities(before, after) {
  return [...after].filter((key) => !before.has(key)).sort()
}
