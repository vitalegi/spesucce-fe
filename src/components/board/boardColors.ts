import type { BoardColor } from '@/types/api'

/**
 * Colori delle board (palette di Tailwind), nell'ordine della palette. Le classi del pallino sono scritte per intero
 * perche' Tailwind le trovi nel sorgente: generarle per concatenazione le farebbe sparire dal CSS. Usarle garantisce
 * anche che esistano le variabili `--color-<nome>-500` usate per tingere la barra in alto.
 */
export const BOARD_COLORS: { value: BoardColor; label: string; dot: string }[] = [
  { value: 'red', label: 'Rosso', dot: 'bg-red-500' },
  { value: 'orange', label: 'Arancione', dot: 'bg-orange-500' },
  { value: 'amber', label: 'Ambra', dot: 'bg-amber-500' },
  { value: 'yellow', label: 'Giallo', dot: 'bg-yellow-500' },
  { value: 'lime', label: 'Lime', dot: 'bg-lime-500' },
  { value: 'green', label: 'Verde', dot: 'bg-green-500' },
  { value: 'emerald', label: 'Smeraldo', dot: 'bg-emerald-500' },
  { value: 'teal', label: 'Verde acqua', dot: 'bg-teal-500' },
  { value: 'cyan', label: 'Ciano', dot: 'bg-cyan-500' },
  { value: 'sky', label: 'Azzurro', dot: 'bg-sky-500' },
  { value: 'blue', label: 'Blu', dot: 'bg-blue-500' },
  { value: 'indigo', label: 'Indaco', dot: 'bg-indigo-500' },
  { value: 'violet', label: 'Viola', dot: 'bg-violet-500' },
  { value: 'purple', label: 'Porpora', dot: 'bg-purple-500' },
  { value: 'fuchsia', label: 'Fucsia', dot: 'bg-fuchsia-500' },
  { value: 'pink', label: 'Rosa', dot: 'bg-pink-500' },
  { value: 'rose', label: 'Rosa antico', dot: 'bg-rose-500' },
]

export function dotClass(color: BoardColor | null | undefined): string | null {
  return BOARD_COLORS.find((c) => c.value === color)?.dot ?? null
}

/** Variabile CSS del colore pieno (tonalita' 500), per bordi e tinte. */
export const colorVar = (color: BoardColor) => `var(--color-${color}-500)`
