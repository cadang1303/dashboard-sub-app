export type CurrencyCode = string
export type LocalDateTime = string
export type BillingCycle = 'MONTHLY' | 'YEARLY'
export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED'
export type SubscriptionDueState = 'OVERDUE' | 'DUE_TODAY' | 'UPCOMING'
export type SubscriptionDueStateResult = SubscriptionDueState | null
export type WarrantyState =
  | 'EXPIRED'
  | 'EXPIRES_TODAY'
  | 'EXPIRING_SOON'
  | 'UNDER_WARRANTY'
export type AuthTokenType = 'EMAIL_VERIFICATION' | 'PASSWORD_RESET'

export interface MoneyValue {
  amount: string
  currency: CurrencyCode
}

export interface SubscriptionDto {
  id: string
  name: string
  provider: string | null
  category: string | null
  amount: string
  currency: CurrencyCode
  billingCycle: BillingCycle
  nextBillingDate: LocalDateTime
  startedAt: LocalDateTime | null
  timezone: string | null
  status: SubscriptionStatus
  reminderDays: number
  notes: string | null
  deletedAt: string | null
  restorableUntil: string | null
  createdAt: string
  updatedAt: string
}

export interface AuditEventDto {
  id: string
  action: 'CREATE' | 'UPDATE' | 'RENEW' | 'DELETE' | 'RESTORE'
  /** Single-user accounts: the actor is always the owner today. */
  actorIsOwner: boolean
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  occurredAt: string
}

export interface Paginated<T> {
  data: T[]
  meta: { page: number, limit: number, totalItems: number, totalPages: number }
}

export interface WarrantyDto {
  id: string
  name: string
  category: string
  brand: string | null
  model: string | null
  seller: string | null
  serialNumber: string | null
  purchaseDate: LocalDateTime
  warrantyEndsAt: LocalDateTime
  timezone: string | null
  purchasePrice: string | null
  currency: CurrencyCode | null
  notes: string | null
  /** Derived from warrantyEndsAt in the record (or account) timezone; independent of deletion. */
  state: WarrantyState
  deletedAt: string | null
  restorableUntil: string | null
  createdAt: string
  updatedAt: string
}

export interface AccountDto {
  id: string
  email: string
  timezone: string
  defaultCurrency: CurrencyCode
  /** Decimal string in defaultCurrency; null when no cap is set. */
  monthlyCap: string | null
}

export interface FxRateDto {
  from: CurrencyCode
  to: CurrencyCode
  /** Units of `to` per one `from`, decimal string for display. */
  rate: string
  observedAt: string
}

export interface BudgetSummaryDto {
  /** Calendar month `YYYY-MM` in the account timezone (OQ-02). */
  month: string
  currency: CurrencyCode
  recurringTotal: string
  expenseTotal: string
  total: string
  cap: string | null
  remaining: string | null
  overage: string | null
  status: 'NO_CAP' | 'UNDER' | 'AT' | 'OVER'
  /** Currencies left out of the totals because no rate was ever stored (OQ-09). */
  missingRates: CurrencyCode[]
  rates: FxRateDto[]
}

export interface BudgetPreviewDto {
  before: BudgetSummaryDto
  after: BudgetSummaryDto
  /** True when the change counts toward this month and the projected total reaches or exceeds the cap. */
  reachesCap: boolean
}

export interface UpcomingItemDto {
  type: 'subscription' | 'warranty'
  id: string
  name: string
  /** Due datetime (subscription) or warranty end, local wall-clock in `timezone`. */
  at: LocalDateTime
  /** Effective timezone: record override or account timezone. */
  timezone: string
  instant: string
  state: SubscriptionDueState | WarrantyState
  /** Original charge (subscription) or purchase price (warranty); null when absent. */
  amount: string | null
  currency: CurrencyCode | null
  billingCycle: BillingCycle | null
  /** `amount` in the account currency; null when same currency, absent, or no rate (OQ-09). */
  converted: { amount: string, currency: CurrencyCode, rate: string, observedAt: string } | null
}

export interface UpcomingDto {
  overdue: UpcomingItemDto[]
  dueToday: UpcomingItemDto[]
  upcoming: UpcomingItemDto[]
  warrantiesExpiring: UpcomingItemDto[]
  warrantiesExpired: UpcomingItemDto[]
}

export interface DashboardSummaryDto {
  budget: BudgetSummaryDto
  activeSubscriptions: number
  warrantiesExpiringSoon: number
  dueToday: UpcomingItemDto[]
  /** At most three items by instant ascending, then converted price descending. */
  preview: UpcomingItemDto[]
  previewTotal: number
  categories: { label: string, amount: string, percent: number }[]
  activity: { id: string, action: AuditEventDto['action'], entityType: 'SUBSCRIPTION' | 'WARRANTY' | 'EXPENSE', entityId: string, name: string, occurredAt: string }[]
}

export interface ExpenseDto {
  id: string
  name: string
  amount: string
  currency: CurrencyCode
  /** Counted in the budget month of this local datetime (OQ-01/02). */
  spentAt: LocalDateTime
  timezone: string | null
  notes: string | null
  deletedAt: string | null
  restorableUntil: string | null
  createdAt: string
  updatedAt: string
}

/** In-app reminder, computed when read (no scheduler, no stored delivery state). */
export interface ReminderDto {
  subscriptionId: string
  name: string
  amount: string
  currency: CurrencyCode
  nextBillingDate: LocalDateTime
  timezone: string
  remindAt: string
  dueAt: string
  overdue: boolean
}
