import { ref } from 'vue'

/**
 * Quante categorie mostrare nei grafici delle uscite per categoria nel tempo (FE-27); 0 = tutte. Preferenza del solo
 * browser, comune ad Andamento e Cashflow.
 */
const TOP_CATEGORIES_KEY = 'spesucce.stats.topCategories'
export const TOP_CATEGORY_OPTIONS = [
  { label: '3 categorie', value: 3 },
  { label: '5 categorie', value: 5 },
  { label: '10 categorie', value: 10 },
  { label: 'Tutte', value: 0 },
]
const DEFAULT_TOP_CATEGORIES = 5

function readTopCategories(): number {
  try {
    const saved = localStorage.getItem(TOP_CATEGORIES_KEY)
    const value = Number(saved)
    return saved !== null && TOP_CATEGORY_OPTIONS.some((o) => o.value === value)
      ? value
      : DEFAULT_TOP_CATEGORIES
  } catch {
    return DEFAULT_TOP_CATEGORIES
  }
}

export function useTopCategories() {
  const topCategories = ref(readTopCategories())
  function setTopCategories(value: number) {
    topCategories.value = value
    try {
      localStorage.setItem(TOP_CATEGORIES_KEY, String(value))
    } catch {
      // storage non disponibile (navigazione privata): la scelta vale solo per questa pagina
    }
  }
  /** Il numero da passare a `categoryTrend` (null = tutte). */
  const topN = () => (topCategories.value === 0 ? null : topCategories.value)
  return { topCategories, setTopCategories, topN }
}
