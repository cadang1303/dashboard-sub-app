import { defaultTimezone } from '../../shared/constants'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'

// Money in minor units: Postgres bigint read back as JS BigInt, never a lossy number.
const moneyInteger = (name: string) => bigint(name, { mode: 'bigint' })
// Instants are timestamptz; wall-clock dates stay text in the record's time zone (see wallClock).
const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' })
// Local wall-clock datetime, validated by localDateTimeSchema; the CHECK guards writes that bypass it.
const wallClockCheck = (name: string, column: AnyPgColumn) =>
  check(name, sql`${column} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$'`)

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    name: text('name'),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    timezone: text('timezone').notNull().default(defaultTimezone),
    defaultCurrency: text('default_currency').notNull().default('VND'),
    // Single monthly cap in defaultCurrency minor units; null means no cap.
    monthlyCapMinor: moneyInteger('monthly_cap_minor'),
    emailVerifiedAt: instant('email_verified_at'),
    // Bumped by change-password; sessions sealed with an older value are rejected (revokes every session).
    sessionVersion: integer('session_version').notNull().default(0),
    // Last "email already has an account" notice; claimed with a conditional UPDATE so the cooldown holds across instances.
    existsNoticeAt: instant('exists_notice_at'),
    createdAt: instant('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: instant('updated_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex('users_email_unique').on(sql`lower(${table.email})`),
    check('users_monthly_cap_positive', sql`${table.monthlyCapMinor} IS NULL OR ${table.monthlyCapMinor} > 0`),
  ],
)

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    provider: text('provider'),
    category: text('category'),
    amountMinor: moneyInteger('amount_minor').notNull(),
    currency: text('currency').notNull().default('VND'),
    billingCycle: text('billing_cycle', {
      enum: ['MONTHLY', 'YEARLY'],
    }).notNull(),
    startedAt: text('started_at'),
    nextBillingDate: text('next_billing_date').notNull(),
    timezone: text('timezone'),
    status: text('status', {
      enum: ['ACTIVE', 'PAUSED', 'CANCELLED'],
    })
      .notNull()
      .default('ACTIVE'),
    deletedAt: instant('deleted_at'),
    reminderDays: integer('reminder_days').notNull().default(7),
    notes: text('notes'),
    createdAt: instant('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: instant('updated_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('subscriptions_user_status_due_idx').on(
      table.userId,
      table.status,
      table.nextBillingDate,
    ),
    check('subscriptions_amount_positive', sql`${table.amountMinor} > 0`),
    check(
      'subscriptions_currency_length',
      sql`length(${table.currency}) = 3`,
    ),
    check(
      'subscriptions_billing_cycle',
      sql`${table.billingCycle} IN ('MONTHLY', 'YEARLY')`,
    ),
    check(
      'subscriptions_status',
      sql`${table.status} IN ('ACTIVE', 'PAUSED', 'CANCELLED')`,
    ),
    // Literal on purpose (DDL cannot take bound params); must equal shared/constants maxReminderDays, see migrations.test.ts.
    check(
      'subscriptions_reminder_days_range',
      sql`${table.reminderDays} >= 0 AND ${table.reminderDays} <= 90`,
    ),
    wallClockCheck('subscriptions_next_billing_date_format', table.nextBillingDate),
    wallClockCheck('subscriptions_started_at_format', table.startedAt),
  ],
)

export const warranties = pgTable(
  'warranties',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    brand: text('brand'),
    model: text('model'),
    category: text('category').notNull(),
    purchaseDate: text('purchase_date').notNull(),
    warrantyEndsAt: text('warranty_ends_at').notNull(),
    timezone: text('timezone'),
    deletedAt: instant('deleted_at'),
    purchasePriceMinor: moneyInteger('purchase_price_minor'),
    currency: text('currency'),
    seller: text('seller'),
    serialNumber: text('serial_number'),
    notes: text('notes'),
    createdAt: instant('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: instant('updated_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('warranties_user_expiration_idx').on(
      table.userId,
      table.warrantyEndsAt,
    ),
    check(
      'warranties_purchase_price_nonnegative',
      sql`${table.purchasePriceMinor} IS NULL OR ${table.purchasePriceMinor} >= 0`,
    ),
    check(
      'warranties_currency_length',
      sql`${table.currency} IS NULL OR length(${table.currency}) = 3`,
    ),
    check(
      'warranties_price_currency_required',
      sql`${table.purchasePriceMinor} IS NULL OR ${table.currency} IS NOT NULL`,
    ),
    check(
      'warranties_date_order',
      sql`${table.warrantyEndsAt} >= ${table.purchaseDate}`,
    ),
    wallClockCheck('warranties_purchase_date_format', table.purchaseDate),
    wallClockCheck('warranties_ends_at_format', table.warrantyEndsAt),
  ],
)

export const expenses = pgTable(
  'expenses',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    amountMinor: moneyInteger('amount_minor').notNull(),
    currency: text('currency').notNull(),
    // Local wall-clock datetime in `timezone` (fallback: account timezone), like other records.
    spentAt: text('spent_at').notNull(),
    timezone: text('timezone'),
    notes: text('notes'),
    deletedAt: instant('deleted_at'),
    createdAt: instant('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: instant('updated_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('expenses_user_spent_idx').on(table.userId, table.spentAt),
    check('expenses_amount_positive', sql`${table.amountMinor} > 0`),
    check('expenses_currency_length', sql`length(${table.currency}) = 3`),
    wallClockCheck('expenses_spent_at_format', table.spentAt),
  ],
)

export const auditEvents = pgTable(
  'audit_events',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    actorUserId: text('actor_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    action: text('action').notNull(),
    beforeJson: text('before_json'),
    afterJson: text('after_json'),
    occurredAt: instant('occurred_at')
      .notNull()
      .$defaultFn(() => new Date()),
    // Insertion order, the tie-break for events in the same millisecond.
    seq: bigint('seq', { mode: 'number' }).generatedAlwaysAsIdentity(),
  },
  (table) => [
    index('audit_events_user_entity_time_idx').on(
      table.userId,
      table.entityType,
      table.entityId,
      table.occurredAt,
    ),
  ],
)

export const authTokens = pgTable(
  'auth_tokens',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type', {
      enum: ['EMAIL_VERIFICATION', 'PASSWORD_RESET'],
    }).notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: instant('expires_at').notNull(),
    consumedAt: instant('consumed_at'),
    createdAt: instant('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex('auth_tokens_hash_unique').on(table.tokenHash),
    index('auth_tokens_user_type_expiry_idx').on(
      table.userId,
      table.type,
      table.expiresAt,
    ),
    check(
      'auth_tokens_type',
      sql`${table.type} IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET')`,
    ),
  ],
)

export const fxRates = pgTable(
  'fx_rates',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    baseCurrency: text('base_currency').notNull(),
    quoteCurrency: text('quote_currency').notNull(),
    rate: text('rate').notNull(),
    observedAt: instant('observed_at').notNull(),
  },
  (table) => [
    uniqueIndex('fx_rates_pair_unique').on(
      table.baseCurrency,
      table.quoteCurrency,
    ),
    check('fx_rates_base_currency_length', sql`length(${table.baseCurrency}) = 3`),
    check('fx_rates_quote_currency_length', sql`length(${table.quoteCurrency}) = 3`),
  ],
)

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type Subscription = typeof subscriptions.$inferSelect
export type NewSubscription = typeof subscriptions.$inferInsert

export type Warranty = typeof warranties.$inferSelect
export type NewWarranty = typeof warranties.$inferInsert

export type AuditEvent = typeof auditEvents.$inferSelect
export type NewAuditEvent = typeof auditEvents.$inferInsert

export type AuthToken = typeof authTokens.$inferSelect
export type NewAuthToken = typeof authTokens.$inferInsert

export type Expense = typeof expenses.$inferSelect
export type NewExpense = typeof expenses.$inferInsert

export type FxRate = typeof fxRates.$inferSelect
export type NewFxRate = typeof fxRates.$inferInsert
