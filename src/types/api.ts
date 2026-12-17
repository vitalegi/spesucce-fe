export type BoardRole = 'OWNER' | 'MEMBER'
export type CategoryType = 'INCOME' | 'EXPENSE'

export interface Board {
  id: number
  name: string
  currency: string
  role: BoardRole
  createdAt: string
  /** funzionalita' opzionali; assenti = tutte abilitate */
  features?: BoardFeatures
  /** colore scelto dall'utente per riconoscere la board (solo per lui); null/assente = nessuno */
  color?: BoardColor | null
}

/** Colori della palette di Tailwind ammessi dal backend per le board. */
export type BoardColor =
  | 'red'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'sky'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'purple'
  | 'fuchsia'
  | 'pink'
  | 'rose'

/** Funzionalita' opzionali della board: movimenti, ricorrenze e trasferimenti sono sempre attivi. */
export interface BoardFeatures {
  goals: boolean
}

export interface BoardRequest {
  name: string
  currency: string
  /** solo alla creazione */
  features?: BoardFeatures
}

export interface BoardFeaturesRequest {
  goals: boolean
  /** conferma la cancellazione dei dati della funzionalita' disabilitata */
  confirmDataLoss?: boolean
}

export interface BoardMember {
  userId: number
  username: string | null
  /** nome visualizzato scelto dall'utente, altrimenti lo username */
  displayName: string | null
  role: BoardRole
  joinedAt: string
}

export interface Invite {
  token: string
  expiresAt: string
}

export interface Account {
  id: number
  boardId: number
  name: string
  initialBalance: number
  /** data di chiusura (inclusa): da allora non si usa in operazioni nuove; null/assente = aperto */
  closedAt?: string | null
}

export interface AccountRequest {
  name: string
  initialBalance: number | null
}

export interface Category {
  id: number
  boardId: number
  name: string
  type: CategoryType
  /** archiviata: non si usa in operazioni nuove, resta in storico, filtri e statistiche */
  archived?: boolean
}

export interface Tag {
  id: number
  boardId: number
  name: string
}

/** Entry reale, oppure occorrenza calcolata di una ricorrenza (`id` null, `recurrenceId` valorizzato). */
export interface Entry {
  id: number | null
  recurrenceId: number | null
  boardId: number
  date: string
  accountId: number
  categoryId: number
  categoryType: CategoryType
  amount: number
  description: string | null
  tagIds: number[]
  cashflowMonths: number | null
  createdBy: string | null
  createdAt: string
  updatedBy: string | null
  updatedAt: string
}

export interface EntryRequest {
  date: string
  accountId: number
  categoryId: number
  amount: number
  description: string | null
  tagIds: number[]
  /** spalma l'importo su N mesi (2-120) nella sola vista cashflow */
  cashflowMonths: number | null
}

/** Modifica in blocco: solo i campi presenti cambiano; description vuota = cancella le descrizioni. */
export interface BulkChange {
  accountId?: number
  categoryId?: number
  addTagIds?: number[]
  removeTagIds?: number[]
  description?: string
}

export type EntrySortField = 'date' | 'amount' | 'description' | 'tag'

export interface EntryQuery {
  search?: string
  tagIds?: number[]
  accountId?: number
  categoryId?: number
  from?: string
  to?: string
  sort?: EntrySortField
  dir?: 'asc' | 'desc'
  page?: number
  size?: number
}

export interface EntryPage {
  items: Entry[]
  total: number
  page: number
  size: number
}

/** Trasferimento; le occorrenze dei trasferimenti ricorrenti hanno `id` null e `recurrenceId`. */
export interface Transfer {
  id: number | null
  recurrenceId: number | null
  boardId: number
  date: string
  fromAccountId: number
  toAccountId: number
  amount: number
  description: string | null
  createdBy: string | null
  createdAt: string
  updatedBy: string | null
  updatedAt: string
}

export interface TransferRequest {
  date: string
  fromAccountId: number
  toAccountId: number
  amount: number
  description: string | null
}

export interface TransferQuery {
  accountId?: number
  from?: string
  to?: string
  page?: number
  size?: number
}

export interface TransferPage {
  items: Transfer[]
  total: number
  page: number
  size: number
}

export type Granularity = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR'

export interface CategoryTotal {
  categoryId: number
  categoryType: CategoryType
  total: number
}

/** Movimenti di un account: netExpense = uscite + trasferimenti in uscita - trasferimenti in entrata. */
export interface AccountTotal {
  accountId: number
  income: number
  expense: number
  transfersIn: number
  transfersOut: number
  netExpense: number
}

export interface Summary {
  income: number
  expense: number
  net: number
  byCategory: CategoryTotal[]
  byAccount: AccountTotal[]
}

export interface TrendPoint {
  periodStart: string
  income: number
  expense: number
}

/** Punto dell'andamento per categoria (`stats/trend?groupBy=CATEGORY`): solo i periodi con movimenti. */
export interface CategoryTrendPoint extends TrendPoint {
  categoryId: number
  categoryType: CategoryType
}

export interface AccountBalance {
  date: string
  accountId: number
  balance: number
}

export interface GoalShare {
  goalId: number
  accountId: number
  percentage: number
}

/** Obiettivo: categoryId null = globale; validFrom/validTo null = vale sempre (default). */
export interface Goal {
  id: number
  boardId: number
  categoryId: number | null
  validFrom: string | null
  validTo: string | null
  shares: GoalShare[]
}

export interface GoalRequest {
  categoryId: number | null
  validFrom: string | null
  validTo: string | null
  shares: { accountId: number; percentage: number }[]
}

/** difference = spent - expected: positiva, gli altri devono all'account; negativa, l'account deve agli altri. */
export interface AccountGoalStatus {
  accountId: number
  spent: number
  expected: number
  difference: number
}

export interface GoalStatus {
  from: string | null
  to: string | null
  uncoveredExpense: number
  accounts: AccountGoalStatus[]
  cumulative: AccountGoalStatus[]
}

export type Frequency = 'WEEKLY' | 'MONTHLY'
/** Ambito di modifica/cancellazione di una ricorrenza: tutta la serie, o da un'occorrenza in poi. */
export type RecurrenceScope = 'ALL' | 'FUTURE'

export interface Recurrence {
  id: number
  boardId: number
  frequency: Frequency
  startDate: string
  endDate: string | null
  accountId: number
  categoryId: number
  categoryType: CategoryType
  amount: number
  description: string | null
  tagIds: number[]
  createdBy: string | null
  createdAt: string
  updatedBy: string | null
  updatedAt: string
}

export interface RecurrenceRequest {
  frequency: Frequency
  startDate: string
  endDate: string | null
  accountId: number
  categoryId: number
  amount: number
  description: string | null
  tagIds: number[]
}

/** Serie ricorrente di trasferimenti: le occorrenze compaiono tra i trasferimenti, mai tra le spese. */
export interface TransferRecurrence {
  id: number
  boardId: number
  frequency: Frequency
  startDate: string
  endDate: string | null
  fromAccountId: number
  toAccountId: number
  amount: number
  description: string | null
  createdBy: string | null
  createdAt: string
  updatedBy: string | null
  updatedAt: string
}

export interface TransferRecurrenceRequest {
  frequency: Frequency
  startDate: string
  endDate: string | null
  fromAccountId: number
  toAccountId: number
  amount: number
  description: string | null
}

/** Mese della vista cashflow (`month` = primo giorno del mese). */
export interface CashflowPoint {
  month: string
  income: number
  expense: number
  net: number
}

/** Cashflow di un mese per una categoria (`groupBy=CATEGORY`): solo le combinazioni con quote. */
export interface CashflowCategoryPoint extends CashflowPoint {
  categoryId: number
  categoryType: CategoryType
}

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE'
export type AuditEntityType =
  | 'BOARD'
  | 'MEMBER'
  | 'ACCOUNT'
  | 'CATEGORY'
  | 'TAG'
  | 'ENTRY'
  | 'TRANSFER'
  | 'RECURRENCE'
  | 'TRANSFER_RECURRENCE'
  | 'GOAL'

/** Modifica registrata: `data` e' l'elemento dopo la modifica (o prima dell'eliminazione), come dalle API. */
export interface AuditLog {
  id: number
  createdAt: string
  user: string | null
  entityType: AuditEntityType
  entityId: number
  action: AuditAction
  data: Record<string, unknown>
}

export interface AuditQuery {
  entityType?: AuditEntityType
  entityId?: number
  action?: AuditAction
  page?: number
  size?: number
}

export interface AuditPage {
  items: AuditLog[]
  total: number
  page: number
  size: number
}

export type CsvExportKind = 'entries' | 'transfers'
/** Formati importabili: export di Spesucce (movimenti o trasferimenti). */
export type ImportFormat = 'entries' | 'transfers'

export interface LineMessage {
  line: number
  message: string
}

export interface ImportResult {
  entries: number
  transfers: number
  createdAccounts: number
  createdCategories: number
  createdTags: number
}
