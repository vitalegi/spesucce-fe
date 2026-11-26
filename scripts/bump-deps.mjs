#!/usr/bin/env node
// Aggiornamento delle dipendenze npm di spesucce-fe. Uso: node scripts/bump-deps.mjs [--apply] [--report <file.md>].
// Dettagli in docs/dependencies.md.
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pickUpdates } from './lib/versions.mjs'
import { auditKeys, formatSpec, newVulnerabilities, parseSpec } from './lib/packages.mjs'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const PACKAGE = join(ROOT, 'package.json')
const LOCK = join(ROOT, 'pnpm-lock.yaml')
const WORK = join(ROOT, 'node_modules', '.bump-deps')
const REGISTRY = 'https://registry.npmjs.org'
const SECTIONS = ['dependencies', 'devDependencies']
/** Gli stessi controlli della CI (.github/workflows/ci.yml). */
const CHECKS = [
  ['exec', 'oxlint', '.'],
  ['exec', 'eslint', '.'],
  ['exec', 'prettier', '--check', '--experimental-cli', 'src/'],
  ['exec', 'vitest', 'run'],
  ['build'],
]

const args = process.argv.slice(2)
if (args.includes('--help')) {
  console.log(`Uso: node scripts/bump-deps.mjs [--apply] [--report <file.md>]
  senza opzioni  elenca aggiornamenti patch/minor e major disponibili (nessuna modifica)
  --apply        applica patch/minor (dirette e indirette) se i controlli della CI passano e
                 non introducono vulnerabilita' HIGH/CRITICAL secondo pnpm audit
  --report FILE  scrive il riepilogo in Markdown (utile per commit e issue)`)
  process.exit(0)
}
const apply = args.includes('--apply')
const reportFile = args.includes('--report') ? args[args.indexOf('--report') + 1] : null

let step = 0
function pnpm(pnpmArgs, log) {
  const result = spawnSync('pnpm', pnpmArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 256 * 1024 * 1024,
  })
  if (log) writeFileSync(join(WORK, log), `${result.stdout ?? ''}\n${result.stderr ?? ''}`)
  return result
}

async function availableVersions(name) {
  const response = await fetch(`${REGISTRY}/${name.replace('/', '%2F')}`, {
    headers: { Accept: 'application/vnd.npm.install-v1+json' },
  })
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
  return Object.keys((await response.json()).versions ?? {})
}

function installedVersion(name) {
  try {
    return JSON.parse(readFileSync(join(ROOT, 'node_modules', name, 'package.json'), 'utf8'))
      .version
  } catch {
    return null
  }
}

function vulnerabilities() {
  // pnpm audit esce con codice != 0 quando trova vulnerabilita': conta solo il JSON
  const { stdout } = pnpm(['audit', '--json'])
  return auditKeys(JSON.parse(stdout))
}

function withUpdates(original, updates) {
  const pkg = JSON.parse(original)
  for (const u of updates) pkg[u.section][u.name] = u.spec
  return `${JSON.stringify(pkg, null, 2)}\n`
}

/** Scrive package.json e lock con gli aggiornamenti indicati e installa (con le indirette, se richiesto). */
function materialize(original, updates, transitive) {
  step += 1
  writeFileSync(PACKAGE, withUpdates(original.package, updates))
  writeFileSync(LOCK, original.lock)
  if (updates.length === 0 && !transitive) {
    return pnpm(['install', '--frozen-lockfile'], `install-${step}.log`).status === 0
  }
  if (pnpm(['install', '--no-frozen-lockfile'], `install-${step}.log`).status !== 0) return false
  return !transitive || pnpm(['update'], `update-${step}.log`).status === 0
}

/** Applica gli aggiornamenti ed esegue i controlli della CI e l'audit; i file restano nello stato provato. */
function check(original, updates, transitive, baseline) {
  const label = [
    ...updates.map((u) => `${u.name}@${u.update}`),
    ...(transitive ? ['indirette'] : []),
  ]
  console.log(`\n[${step + 1}] verifica: ${label.join(', ')}`)
  if (!materialize(original, updates, transitive)) {
    return { ok: false, reason: `installazione fallita (node_modules/.bump-deps, passo ${step})` }
  }
  for (const [i, command] of CHECKS.entries()) {
    if (pnpm(command, `check-${step}-${i}.log`).status !== 0) {
      return {
        ok: false,
        reason: `"pnpm ${command.join(' ')}" fallito (node_modules/.bump-deps/check-${step}-${i}.log)`,
      }
    }
  }
  const introduced = newVulnerabilities(baseline, vulnerabilities())
  if (introduced.length > 0)
    return { ok: false, reason: `nuove vulnerabilita': ${introduced.join(', ')}` }
  return { ok: true }
}

const row = (cells) => `| ${cells.join(' | ')} |`

async function main() {
  mkdirSync(WORK, { recursive: true })
  const original = { package: readFileSync(PACKAGE, 'utf8'), lock: readFileSync(LOCK, 'utf8') }
  const pkg = JSON.parse(original.package)
  const entries = []
  for (const section of SECTIONS) {
    for (const [name, spec] of Object.entries(pkg[section] ?? {})) {
      const parsed = parseSpec(spec)
      if (!parsed) continue
      const current = installedVersion(name) ?? parsed.version
      const { update, major } = pickUpdates(current, await availableVersions(name))
      entries.push({
        section,
        name,
        current,
        update,
        major,
        spec: update ? formatSpec(parsed, update) : spec,
      })
    }
  }
  const candidates = entries.filter((e) => e.update)
  const majors = entries.filter((e) => e.major)

  console.log('Dipendenze dirette:')
  for (const e of entries) {
    console.log(
      `  ${e.name.padEnd(30)} ${e.current.padEnd(10)} patch/minor: ${e.update ?? '-'}  major: ${e.major ?? '-'}`,
    )
  }

  const applied = []
  const rejected = []
  let transitive = null
  let before = null
  if (apply) {
    before = vulnerabilities()
    const all = check(original, candidates, true, before)
    if (all.ok) {
      applied.push(...candidates)
      transitive = 'applicate'
    } else {
      console.log(`  -> scartati insieme (${all.reason}): provo uno per volta`)
      for (const candidate of candidates) {
        const result = check(original, [...applied, candidate], false, before)
        if (result.ok) applied.push(candidate)
        else rejected.push({ ...candidate, reason: result.reason })
      }
      const indirect = check(original, applied, true, before)
      transitive = indirect.ok ? 'applicate' : `scartate: ${indirect.reason}`
      // stato finale: le dirette accettate, con le indirette solo se hanno superato i controlli
      if (!indirect.ok) materialize(original, applied, false)
    }
  }

  const lines = [
    `# Aggiornamento dipendenze spesucce-fe (${new Date().toISOString().slice(0, 10)})`,
    '',
  ]
  if (!apply)
    lines.push('Solo report: nessuna modifica (usare `--apply` per applicare patch/minor).', '')
  lines.push('## Patch/minor dirette', '')
  if (candidates.length === 0) lines.push('Nessun aggiornamento patch/minor disponibile.')
  else {
    lines.push(row(['Pacchetto', 'Da', 'A', 'Esito']), row(['---', '---', '---', '---']))
    for (const c of candidates) {
      const outcome = !apply
        ? 'da applicare'
        : applied.includes(c)
          ? 'applicato'
          : `scartato: ${rejected.find((r) => r.name === c.name)?.reason}`
      lines.push(row([c.name, c.current, c.update, outcome]))
    }
  }
  if (apply) lines.push('', `Dipendenze indirette (pnpm update entro i range): ${transitive}.`)
  lines.push('', '## Major disponibili (da confermare, non applicati)', '')
  if (majors.length === 0) lines.push('Nessuna.')
  else {
    lines.push(row(['Pacchetto', 'Attuale', 'Major']), row(['---', '---', '---']))
    for (const m of majors) lines.push(row([m.name, m.current, m.major]))
  }
  if (before)
    lines.push('', `Vulnerabilita' HIGH/CRITICAL prima degli aggiornamenti: ${before.size}.`)
  const report = lines.join('\n') + '\n'
  console.log(`\n${report}`)
  if (reportFile) writeFileSync(reportFile, report)
}

main().catch((error) => {
  console.error(error.message ?? error)
  process.exit(1)
})
