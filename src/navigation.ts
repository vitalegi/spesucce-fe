import type { RouteLocationRaw, RouteRecordNameGeneric } from 'vue-router'
import type { BoardFeatures } from '@/types/api'

export type SectionKey = 'entries' | 'recurrences' | 'transfers' | 'stats' | 'goals' | 'settings'

export interface Section {
  key: SectionKey
  label: string
  /** etichetta breve per la barra in basso su mobile */
  shortLabel: string
  icon: string
  to: RouteLocationRaw
}

/**
 * Sezioni di una board, nello stesso ordine nel menu desktop e nella barra in basso su mobile. Le sezioni delle
 * funzionalita' disabilitate (es. obiettivi) non compaiono.
 */
export function boardSections(boardId: number, features?: BoardFeatures): Section[] {
  const to = (name: string) => ({ name, params: { boardId } })
  const sections: Section[] = [
    {
      key: 'entries',
      label: 'Movimenti',
      shortLabel: 'Movimenti',
      icon: 'i-lucide-list',
      to: to('entries'),
    },
    {
      key: 'recurrences',
      label: 'Ricorrenze',
      shortLabel: 'Ricorr.',
      icon: 'i-lucide-repeat',
      to: to('recurrences'),
    },
    {
      key: 'transfers',
      label: 'Trasferimenti',
      shortLabel: 'Trasf.',
      icon: 'i-lucide-arrow-left-right',
      to: to('transfers'),
    },
    {
      key: 'stats',
      label: 'Statistiche',
      shortLabel: 'Statistiche',
      icon: 'i-lucide-chart-column',
      to: to('stats'),
    },
    {
      key: 'goals',
      label: 'Obiettivi',
      shortLabel: 'Obiettivi',
      icon: 'i-lucide-percent',
      to: to('goals'),
    },
    {
      key: 'settings',
      label: 'Impostazioni',
      shortLabel: 'Impost.',
      icon: 'i-lucide-settings',
      to: to('board-settings'),
    },
  ]
  return sections.filter((s) => s.key !== 'goals' || features?.goals !== false)
}

const SECTION_OF_ROUTE: Record<string, SectionKey> = {
  entries: 'entries',
  recurrences: 'recurrences',
  transfers: 'transfers',
  stats: 'stats',
  goals: 'goals',
  'board-settings': 'settings',
}

/** Sezione evidenziata per la rotta corrente (le sotto-pagine appartengono alla loro sezione). */
export function activeSection(routeName: RouteRecordNameGeneric | undefined): SectionKey | null {
  return typeof routeName === 'string' ? (SECTION_OF_ROUTE[routeName] ?? null) : null
}
