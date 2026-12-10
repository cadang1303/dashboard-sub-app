import { defaultTimezone } from '../../shared/constants'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import {
  check,
  customType,
  index,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { assertSQLiteInteger } from '../utils/money'

const safeInteger = customType<{
  data: number
  driverData: bigint | number
}>({
  dataType: () => 'integer',
  fromDriver(value) {
    const result = Number(value)
    if (!Number.isSafeInteger(result)) {
      throw new RangeError('SQLite integer is outside the safe number range')
    }
    return result
  },
  toDriver(value) {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError('SQLite integer is outside the safe number range')
    }
    return BigInt(value)
  },
})

const moneyInteger = customType<{
  data: bigint
  driverData: bigint | number
}>({
  dataType: () => 'integer',
  fromDriver(value) {
    if (typeof value === 'number' && !Number.isSafeInteger(value)) {
      throw new RangeError('SQLite money integer was returned outside the safe JS range')
    }
    return assertSQLiteInteger(BigInt(value))
  },
  toDriver: assertSQLiteInteger,
})

const timestampMs = customType<{
  data: Date
  driverData: bigint | number
}>({
  dataType: () => 'integer',
  fromDriver(value) {
    const milliseconds = Number(value)
    if (!Number.isSafeInteger(milliseconds)) {
      throw new RangeError('SQLite timestamp is outside the safe number range')
    }
    return new Date(milliseconds)
  },
  toDriver: (value) => BigInt(value.getTime()),
})

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    name: text('name'),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    timezone: text('timezone').notNull().default(defaultTimezone),
    defaultCurrency: text('default_currency').notNull().default('VND'),
    // Single monthly cap in defaultCurrency minor units; null means no cap. Positivity is validated by the API (a CHECK here would force a users table rebuild).
    monthlyCapMinor: moneyInteger('monthly_cap_minor'),
    emailVerifiedAt: timestampMs('email_verified_at'),
    // Bumped by change-password; sessions sealed with an older value are rejected (revokes every session).
    sessionVersion: safeInteger('session_version').notNull().default(0),
    createdAt: timestampMs('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestampMs('updated_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex('users_email_unique').on(sql`${table.email} COLLATE NOCASE`),
  ],
)

export const subscriptions = sqliteTable(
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
    deletedAt: timestampMs('deleted_at'),
    reminderDays: safeInteger('reminder_days').notNull().default(7),
    notes: text('notes'),
    createdAt: timestampMs('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestampMs('updated_at')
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
  ],
)

export const warranties = sqliteTable(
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
    deletedAt: timestampMs('deleted_at'),
    purchasePriceMinor: moneyInteger('purchase_price_minor'),
    currency: text('currency'),
    seller: text('seller'),
    serialNumber: text('serial_number'),
    notes: text('notes'),
    createdAt: timestampMs('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestampMs('updated_at')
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
  ],
)

export const expenses = sqliteTable(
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
    deletedAt: timestampMs('deleted_at'),
    createdAt: timestampMs('created_at')
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: timestampMs('updated_at')
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('expenses_user_spent_idx').on(table.userId, table.spentAt),
    check('expenses_amount_positive', sql`${table.amountMinor} > 0`),
    check('expenses_currency_length', sql`length(${table.currency}) = 3`),
  ],
)

export const auditEvents = sqliteTable(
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
    occurredAt: timestampMs('occurred_at')
      .notNull()
      .$defaultFn(() => new Date()),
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

export const authTokens = sqliteTable(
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
    expiresAt: timestampMs('expires_at').notNull(),
    consumedAt: timestampMs('consumed_at'),
    createdAt: timestampMs('created_at')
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

export const fxRates = sqliteTable(
  'fx_rates',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    baseCurrency: text('base_currency').notNull(),
    quoteCurrency: text('quote_currency').notNull(),
    rate: text('rate').notNull(),
    observedAt: timestampMs('observed_at').notNull(),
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
