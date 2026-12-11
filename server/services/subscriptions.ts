import { and, asc, count, desc, eq, gte, ilike, isNotNull, isNull, lte, sql, type SQL } from 'drizzle-orm'
import { restoreWindowDays } from '#shared/constants'
import type { AuditEventDto, Paginated, SubscriptionDto } from '#shared/types/domain'
import type { SubscriptionCreateInput, SubscriptionListQuery, SubscriptionPatchInput } from '#shared/schemas/subscriptions'
import { db } from '../database'
import { subscriptions } from '../database/schema'
import { calculateRenewalDate, isRestoreEligible, restorableUntil } from '../utils/date'
import { minorUnitsToDecimalString } from '../utils/money'
import { getLocalDateTimeAt } from '../utils/timezone'
import { fail } from '../utils/errors'
import { accountTimezone, assertNotFuture, audit as writeAudit, escapeLike, getHistory, toMinor, type AuditAction, type Tx } from './records'

type Row = typeof subscriptions.$inferSelect

export function toSubscriptionDto(row: Row, now = new Date()): SubscriptionDto {
  const deletedAt = row.deletedAt
  return {
    id: row.id,
    name: row.name,
    provider: row.provider,
    category: row.category,
    amount: minorUnitsToDecimalString(row.amountMinor, row.currency),
    currency: row.currency,
    billingCycle: row.billingCycle,
    nextBillingDate: row.nextBillingDate,
    startedAt: row.startedAt,
    timezone: row.timezone,
    status: row.status,
    reminderDays: row.reminderDays,
    notes: row.notes,
    deletedAt: deletedAt?.toISOString() ?? null,
    restorableUntil: restorableUntil(deletedAt, now),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

/**
 * Owner-scoped lookup; includes soft-deleted rows. Another owner's id is indistinguishable from a missing one.
 * Inside a transaction the row is locked, so a concurrent change waits and then sees this one's result.
 */
async function findOwned(userId: string, id: string, tx?: Tx): Promise<Row> {
  const query = (tx ?? db).select().from(subscriptions).where(and(eq(subscriptions.id, id), eq(subscriptions.userId, userId)))
  const [row] = tx ? await query.for('update') : await query
  return row ?? fail(404, 'NOT_FOUND', 'Không tìm thấy gói định kỳ.')
}

async function findEditable(userId: string, id: string, tx?: Tx): Promise<Row> {
  const row = await findOwned(userId, id, tx)
  if (row.deletedAt) fail(409, 'RECORD_DELETED', 'Gói định kỳ đã bị xóa; khôi phục trước khi thay đổi.')
  return row
}

export async function listSubscriptions(userId: string, query: SubscriptionListQuery, now = new Date()): Promise<Paginated<SubscriptionDto>> {
  const t = subscriptions
  const filters: (SQL | undefined)[] = [
    eq(t.userId, userId),
    query.deleted ? isNotNull(t.deletedAt) : isNull(t.deletedAt),
    query.status ? eq(t.status, query.status) : undefined,
    query.search ? ilike(t.name, `%${escapeLike(query.search)}%`) : undefined,
    query.currency ? eq(t.currency, query.currency) : undefined,
    query.amountMin && query.currency ? gte(t.amountMinor, toMinor(query.amountMin, query.currency)) : undefined,
    query.amountMax && query.currency ? lte(t.amountMinor, toMinor(query.amountMax, query.currency)) : undefined,
    query.dueFrom ? gte(t.nextBillingDate, query.dueFrom) : undefined,
    query.dueTo ? lte(t.nextBillingDate, query.dueTo) : undefined,
    query.startFrom ? gte(t.startedAt, query.startFrom) : undefined,
    query.startTo ? lte(t.startedAt, query.startTo) : undefined,
  ]
  const where = and(...filters.filter(Boolean))
  const order = query.sortOrder === 'desc' ? desc : asc
  const sortColumn = { nextBillingDate: t.nextBillingDate, name: sql`lower(${t.name})`, createdAt: t.createdAt }[query.sortBy]

  const [total] = await db.select({ n: count() }).from(t).where(where)
  const totalItems = total?.n ?? 0
  const rows = await db.select().from(t).where(where)
    .orderBy(order(sortColumn), asc(t.id))
    .limit(query.limit).offset((query.page - 1) * query.limit)

  return {
    data: rows.map((row) => toSubscriptionDto(row, now)),
    meta: { page: query.page, limit: query.limit, totalItems, totalPages: Math.ceil(totalItems / query.limit) },
  }
}

export async function getSubscription(userId: string, id: string, now = new Date()): Promise<SubscriptionDto> {
  return toSubscriptionDto(await findOwned(userId, id), now)
}

export async function createSubscription(userId: string, input: SubscriptionCreateInput, now = new Date()): Promise<SubscriptionDto> {
  assertStartNotFuture(input.startedAt, input.timezone ?? await accountTimezone(userId), now)
  const { amount, ...fields } = input
  const amountMinor = toMinor(amount, input.currency)

  return db.transaction(async (tx) => {
    const [row] = await tx.insert(subscriptions)
      .values({ ...fields, userId, amountMinor, createdAt: now, updatedAt: now })
      .returning()
    const dto = toSubscriptionDto(row!, now)
    await audit(tx, userId, row!.id, 'CREATE', null, dto, now)
    return dto
  })
}

export async function updateSubscription(userId: string, id: string, patch: SubscriptionPatchInput, now = new Date()): Promise<SubscriptionDto> {
  // Read before the transaction so the row lock is held only for the write.
  const fallbackTimezone = await accountTimezone(userId)
  return db.transaction(async (tx) => {
    const current = await findEditable(userId, id, tx)
    const before = toSubscriptionDto(current, now)
    const { amount, ...fields } = patch
    const currency = patch.currency ?? current.currency
    const timezone = patch.timezone === undefined ? current.timezone : patch.timezone
    if (patch.startedAt !== undefined || patch.timezone !== undefined) {
      assertStartNotFuture(patch.startedAt === undefined ? current.startedAt : patch.startedAt, timezone ?? fallbackTimezone, now)
    }
    // Re-validate precision when only the currency changes (e.g. 12.34 USD → VND must fail).
    const amountMinor = amount !== undefined || patch.currency !== undefined
      ? toMinor(amount ?? before.amount, currency)
      : current.amountMinor
    const [row] = await tx.update(subscriptions)
      .set({ ...fields, amountMinor, updatedAt: now })
      .where(and(eq(subscriptions.id, id), eq(subscriptions.userId, userId)))
      .returning()
    const after = toSubscriptionDto(row!, now)
    await audit(tx, userId, id, 'UPDATE', before, after, now)
    return after
  })
}

/** BR-06: early renewal advances from the current due date, overdue from `renewedAt`; ACTIVE only. */
export async function renewSubscription(userId: string, id: string, renewedAt: string | undefined, now = new Date()): Promise<SubscriptionDto> {
  // Read before the transaction so the row lock is held only for the write.
  const fallbackTimezone = await accountTimezone(userId)
  return db.transaction(async (tx) => {
    const current = await findEditable(userId, id, tx)
    if (current.status !== 'ACTIVE') fail(409, 'NOT_ACTIVE', 'Chỉ gói đang hoạt động mới gia hạn được.')
    const timezone = current.timezone ?? fallbackTimezone
    assertNotFuture('renewedAt', renewedAt, timezone, now, 'Ngày gia hạn không được ở tương lai.')
    const base = renewedAt ?? getLocalDateTimeAt(now, timezone)
    // shortcut: the anchor is startedAt's day, which is wrong without startedAt (a 31 → 28 clamp sticks), after an overdue
    // renewal re-based the cycle, or when the user deliberately moved billing to a month end earlier than startedAt's day
    // (treated as a clamp). Store a billing day column if any of these matters.
    const nextBillingDate = calculateRenewalDate(current.nextBillingDate, base, current.billingCycle, current.startedAt)
    const before = toSubscriptionDto(current, now)
    const [row] = await tx.update(subscriptions).set({ nextBillingDate, updatedAt: now })
      .where(eq(subscriptions.id, id)).returning()
    const after = toSubscriptionDto(row!, now)
    await audit(tx, userId, id, 'RENEW', before, after, now)
    return after
  })
}

/** Soft delete only; rows are never removed so history stays readable. */
export async function deleteSubscription(userId: string, id: string, now = new Date()): Promise<SubscriptionDto> {
  return db.transaction(async (tx) => {
    const before = toSubscriptionDto(await findEditable(userId, id, tx), now)
    const [row] = await tx.update(subscriptions).set({ deletedAt: now, updatedAt: now })
      .where(eq(subscriptions.id, id)).returning()
    const after = toSubscriptionDto(row!, now)
    await audit(tx, userId, id, 'DELETE', before, after, now)
    return after
  })
}

export async function restoreSubscription(userId: string, id: string, now = new Date()): Promise<SubscriptionDto> {
  return db.transaction(async (tx) => {
    const current = await findOwned(userId, id, tx)
    if (!current.deletedAt) fail(409, 'NOT_DELETED', 'Gói định kỳ chưa bị xóa.')
    if (!isRestoreEligible(current.deletedAt, now)) fail(409, 'RESTORE_WINDOW_EXPIRED', `Đã quá ${restoreWindowDays} ngày nên không thể khôi phục.`)
    const before = toSubscriptionDto(current, now)
    const [row] = await tx.update(subscriptions).set({ deletedAt: null, updatedAt: now })
      .where(eq(subscriptions.id, id)).returning()
    const after = toSubscriptionDto(row!, now)
    await audit(tx, userId, id, 'RESTORE', before, after, now)
    return after
  })
}

export async function getSubscriptionHistory(userId: string, id: string): Promise<AuditEventDto[]> {
  await findOwned(userId, id)
  return getHistory(userId, 'SUBSCRIPTION', id)
}

function assertStartNotFuture(startedAt: string | null | undefined, timezone: string, now: Date) {
  assertNotFuture('startedAt', startedAt, timezone, now, 'Ngày bắt đầu không được ở tương lai.')
}

function audit(tx: Tx, userId: string, entityId: string, action: AuditAction, before: SubscriptionDto | null, after: SubscriptionDto | null, now: Date) {
  return writeAudit(tx, userId, 'SUBSCRIPTION', entityId, action, before, after, now)
}

/** The caller's ACTIVE, non-deleted subscriptions: the set budget, dashboard, upcoming and reminders count. */
export async function listActiveSubscriptions(userId: string): Promise<Row[]> {
  return db.select().from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), isNull(subscriptions.deletedAt), eq(subscriptions.status, 'ACTIVE')))
}
