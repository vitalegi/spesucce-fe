import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'

/**
 * Service worker con la cache dell'app (FE-19, eccezione di spesucce allo stack comune): generato in build da
 * `build/service-worker.js` con l'elenco esatto dei file da salvare (`PRECACHE`) e una versione che cambia a
 * ogni build (`VERSION`): il browser vede un `sw.js` diverso, installa la nuova cache e cancella la vecchia.
 */

/** File da salvare all'installazione: la radice e tutti i file pubblicati, tranne il worker e le source map. */
export function precacheList(bundleFiles: string[], publicFiles: string[]): string[] {
  const files = [...bundleFiles, ...publicFiles].filter(
    (file) => file !== 'sw.js' && !file.endsWith('.map'),
  )
  return ['/', ...[...new Set(files)].sort().map((file) => `/${file}`)]
}

export function renderServiceWorker(template: string, precache: string[]): string {
  const version = createHash('sha256').update(JSON.stringify(precache)).digest('hex').slice(0, 12)
  // si sostituiscono solo le assegnazioni, non eventuali citazioni dei segnaposto nei commenti
  return template
    .replace(/(const PRECACHE = )__PRECACHE__/, (_, decl: string) => decl + JSON.stringify(precache))
    .replace(/(const VERSION = )__VERSION__/, (_, decl: string) => decl + JSON.stringify(version))
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory()
      ? listFiles(path).map((child) => `${name}/${child}`)
      : [name]
  })
}

/** Plugin Vite: in build emette `sw.js` (in sviluppo non c'e' service worker). */
export function serviceWorker(templatePath: string): Plugin {
  let config: ResolvedConfig
  return {
    name: 'spesucce-service-worker',
    apply: 'build',
    // dopo gli altri plugin: l'index.html entra nel bundle solo nel generateBundle del plugin HTML di Vite
    enforce: 'post',
    configResolved(resolved) {
      config = resolved
    },
    generateBundle(_options, bundle) {
      const publicFiles = config.publicDir ? listFiles(config.publicDir) : []
      const source = renderServiceWorker(
        readFileSync(templatePath, 'utf8'),
        precacheList(Object.keys(bundle), publicFiles),
      )
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

