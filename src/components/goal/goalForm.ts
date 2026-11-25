import { toIsoDate } from '@/composables/format'
import type { Goal, GoalRequest } from '@/types/api'

export interface ShareForm {
  accountId: number
  name: string
  percentage: number | null
}

export interface GoalForm {
  categoryId: number | null
  always: boolean
  validFrom: Date | null
  validTo: Date | null
  shares: ShareForm[]
}

const SCALE = 1_000_000
/** Tolleranza sulla somma delle quote, la stessa del backend. */
export const TOLERANCE = 0.01

/** Parti uguali con 6 decimali: l'ultima assorbe il resto, cosi' la somma e' esattamente 100. */
function equalSplit(count: number): number[] {
  if (count === 0) return []
  const each = Math.floor((100 / count) * SCALE) / SCALE
  const last = Math.round((100 - each * (count - 1)) * SCALE) / SCALE
  return [...Array<number>(count - 1).fill(each), last]
}

/** Nuovo obiettivo: globale, sempre valido, uscite divise in parti uguali tra gli account. */
export function emptyGoalForm(accounts: { id: number; name: string }[]): GoalForm {
  const split = equalSplit(accounts.length)
  return {
    categoryId: null,
    always: true,
    validFrom: null,
    validTo: null,
    shares: accounts.map((a, i) => ({ accountId: a.id, name: a.name, percentage: split[i]! })),
  }
}

const parseDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y!, m! - 1, d)
}

/** Form da un obiettivo: una riga per ogni account attuale (0% per quelli senza quota). */
export function formFromGoal(goal: Goal, accounts: { id: number; name: string }[]): GoalForm {
  return {
    categoryId: goal.categoryId,
    always: goal.validFrom === null,
    validFrom: goal.validFrom ? parseDate(goal.validFrom) : null,
    validTo: goal.validTo ? parseDate(goal.validTo) : null,
    shares: accounts.map((a) => ({
      accountId: a.id,
      name: a.name,
      percentage: goal.shares.find((s) => s.accountId === a.id)?.percentage ?? 0,
    })),
  }
}

export function sharesTotal(form: GoalForm): number {
  return form.shares.reduce((sum, s) => sum + (s.percentage ?? 0), 0)
}

export function isComplete(form: GoalForm): boolean {
  const sharesOk =
    form.shares.length > 0 &&
    form.shares.every((s) => s.percentage !== null && s.percentage >= 0 && s.percentage <= 100) &&
    Math.abs(sharesTotal(form) - 100) <= TOLERANCE
  const rangeOk =
    form.always ||
    (form.validFrom !== null && form.validTo !== null && form.validFrom <= form.validTo)
  return sharesOk && rangeOk
}

export function toRequest(form: GoalForm): GoalRequest {
  if (!isComplete(form)) throw new Error('Obiettivo incompleto')
  return {
    categoryId: form.categoryId,
    validFrom: form.always ? null : toIsoDate(form.validFrom!),
    validTo: form.always ? null : toIsoDate(form.validTo!),
    shares: form.shares.map((s) => ({ accountId: s.accountId, percentage: s.percentage! })),
  }
}
