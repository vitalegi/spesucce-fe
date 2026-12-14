/** Colori dei grafici: Chart.js non legge le variabili CSS, quindi si risolvono dal tema Nuxt UI (chiaro o scuro). */
export interface ChartTheme {
  text: string
  grid: string
  /** bordo delle fette della ciambella: lo sfondo, cosi' le fette restano separate in entrambi i temi */
  slice: string
}

// valori predefiniti di Chart.js, usati se le variabili del tema non sono definite
const DEFAULTS: ChartTheme = { text: '#666', grid: 'rgba(0, 0, 0, 0.1)', slice: '#fff' }

export function readChartTheme(root: HTMLElement): ChartTheme {
  const style = getComputedStyle(root)
  return {
    text: style.getPropertyValue('--ui-text-muted').trim() || DEFAULTS.text,
    grid: style.getPropertyValue('--ui-border').trim() || DEFAULTS.grid,
    slice: style.getPropertyValue('--ui-bg').trim() || DEFAULTS.slice,
  }
}
