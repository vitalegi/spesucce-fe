import { formatDate, formatMoney } from '@/composables/format'
import type { AuditAction, AuditEntityType, AuditLog } from '@/types/api'

export const ENTITY_LABELS: Record<AuditEntityType, string> = {
  BOARD: 'Board',
  MEMBER: 'Membro',
  ACCOUNT: 'Account',
  CATEGORY: 'Categoria',
  TAG: 'Tag',
  ENTRY: 'Movimento',
  TRANSFER: 'Trasferimento',
  RECURRENCE: 'Ricorrenza',
  TRANSFER_RECURRENCE: 'Trasferimento ricorrente',
  GOAL: 'Obiettivo',
}

const ACTION_LABELS: Record<AuditAction, string> = {
  CREATE: 'Creato',
  UPDATE: 'Modificato',
  DELETE: 'Eliminato',
}

export const entityLabel = (type: AuditEntityType) => ENTITY_LABELS[type]
export const actionLabel = (action: AuditAction) => ACTION_LABELS[action]

interface Names {
  accountName: (id: number) => string
  categoryName: (id: number) => string
}

const str = (v: unknown) => (typeof v === 'string' ? v : null)
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v))
const join = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ')

/** Riassunto leggibile dell'istantanea salvata nell'audit log. */
export function describeChange(log: AuditLog, names: Names, currency: string): string {
  const d = log.data
  const date = str(d.date) ?? str(d.startDate)
  switch (log.entityType) {
    case 'ENTRY':
    case 'RECURRENCE': {
      const sign = d.categoryType === 'EXPENSE' ? -1 : 1
      return join([
        date ? formatDate(date) : null,
        formatMoney(sign * num(d.amount), currency),
        names.categoryName(num(d.categoryId)),
        names.accountName(num(d.accountId)),
        str(d.description),
      ])
    }
    case 'TRANSFER':
    case 'TRANSFER_RECURRENCE':
      return join([
        date ? formatDate(date) : null,
        `${names.accountName(num(d.fromAccountId))} → ${names.accountName(num(d.toAccountId))}`,
        formatMoney(num(d.amount), currency),
        str(d.description),
      ])
    case 'GOAL':
      return d.categoryId == null ? 'Tutte le uscite' : names.categoryName(num(d.categoryId))
    case 'MEMBER':
      return str(d.username) ?? `utente ${log.entityId}`
    default:
      return str(d.name) ?? `#${log.entityId}`
  }
}
