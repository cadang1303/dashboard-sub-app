import { and, count, desc, eq, ilike, isNotNull, isNull, sql, type SQL } from 'drizzle-orm'
import { restoreWindowDays } from '#shared/constants'
import type { AuditEventDto, ExpenseDto, Paginated } from '#shared/types/domain'
import type { ExpenseCreateInput, ExpenseListQuery, ExpensePatchInput } from '#shared/schemas/expenses'
import { db } from '../database'
import { expenses } from '../database/schema'
import { isRestoreEligible, restorableUntil } from '../utils/date'
import { minorUnitsToDecimalString } from '../utils/money'
import { fail } from '../utils/errors'
import { accountTimezone, assertNotFuture, audit, escapeLike, getHistory, toMinor, type AuditAction, type Tx } from './records'

type Row = typeof expenses.$inferSelect

export function toExpenseDto(row: Row, now = new Date()): ExpenseDto {
  const deletedAt = row.deletedAt
  return {
    id: row.id,
    name: row.name,
    amount: minorUnitsToDecimalString(row.amountMinor, row.currency),
    currency: row.currency,
    spentAt: row.spentAt,
    timezone: row.timezone,
    notes: row.notes,
    deletedAt: deletedAt?.toISOString() ?? null,
    restorableUntil: restorableUntil(deletedAt, now),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

/** Inside a transaction the row is locked, so a concurrent change waits and then sees this one's result. */
async function findOwned(userId: string, id: string, tx?: Tx): Promise<Row> {
  const query = (tx ?? db).select().from(expenses).where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
  const [row] = tx ? await query.for('update') : await query
  return row ?? fail(404, 'NOT_FOUND', 'Không tìm thấy khoản chi.')
}

async function findEditable(userId: string, id: string, tx?: Tx): Promise<Row> {
  const row = await findOwned(userId, id, tx)
  if (row.deletedAt) fail(409, 'RECORD_DELETED', 'Khoản chi đã bị xóa; khôi phục trước khi thay đổi.')
  return row
}

async function write(tx: Tx, userId: string, id: string, action: AuditAction, before: ExpenseDto | null, set: Partial<typeof expenses.$inferInsert>, now: Date): Promise<ExpenseDto> {
  const [row] = await tx.update(expenses).set({ ...set, updatedAt: now })
    .where(and(eq(expenses.id, id), eq(expenses.userId, userId))).returning()
  const after = toExpenseDto(row!, now)
  await audit(tx, userId, 'EXPENSE', id, action, before, after, now)
  return after
}

export async function listExpenses(userId: string, query: ExpenseListQuery, now = new Date()): Promise<Paginated<ExpenseDto>> {
  const t = expenses
  const filters: (SQL | undefined)[] = [
    eq(t.userId, userId),
    query.deleted ? isNotNull(t.deletedAt) : isNull(t.deletedAt),
    query.search ? ilike(t.name, `%${escapeLike(query.search)}%`) : undefined,
    query.month ? sql`left(${t.spentAt}, 7) = ${query.month}` : undefined,
  ]
  const where = and(...filters.filter(Boolean))
  const [total] = await db.select({ n: count() }).from(t).where(where)
  const totalItems = total?.n ?? 0
  const rows = await db.select().from(t).where(where)
    .orderBy(desc(t.spentAt), desc(t.createdAt))
    .limit(query.limit).offset((query.page - 1) * query.limit)
  return {
    data: rows.map((row) => toExpenseDto(row, now)),
    meta: { page: query.page, limit: query.limit, totalItems, totalPages: Math.ceil(totalItems / query.limit) },
  }
}

export async function getExpense(userId: string, id: string, now = new Date()): Promise<ExpenseDto> {
  return toExpenseDto(await findOwned(userId, id), now)
}

export async function createExpense(userId: string, input: ExpenseCreateInput, now = new Date()): Promise<ExpenseDto> {
  const { amount, ...fields } = input
  assertNotFuture('spentAt', input.spentAt, input.timezone ?? await accountTimezone(userId), now, 'Ngày chi không được ở tương lai.')
  const amountMinor = toMinor(amount, input.currency)
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(expenses).values({ ...fields, amountMinor, userId, createdAt: now, updatedAt: now }).returning()
    const dto = toExpenseDto(row!, now)
    await audit(tx, userId, 'EXPENSE', row!.id, 'CREATE', null, dto, now)
    return dto
  })
}

export async function updateExpense(userId: string, id: string, patch: ExpensePatchInput, now = new Date()): Promise<ExpenseDto> {
  // Read before the transaction so the row lock is held only for the write.
  const fallbackTimezone = await accountTimezone(userId)
  return db.transaction(async (tx) => {
    const current = await findEditable(userId, id, tx)
    const before = toExpenseDto(current, now)
    const { amount, ...fields } = patch
    const timezone = (patch.timezone === undefined ? current.timezone : patch.timezone) ?? fallbackTimezone
    assertNotFuture('spentAt', patch.spentAt ?? current.spentAt, timezone, now, 'Ngày chi không được ở tương lai.')
    const amountMinor = toMinor(amount ?? before.amount, patch.currency ?? current.currency)
    return write(tx, userId, id, 'UPDATE', before, { ...fields, amountMinor }, now)
  })
}

export async function deleteExpense(userId: string, id: string, now = new Date()): Promise<ExpenseDto> {
  return db.transaction(async (tx) => {
    const before = toExpenseDto(await findEditable(userId, id, tx), now)
    return write(tx, userId, id, 'DELETE', before, { deletedAt: now }, now)
  })
}

export async function restoreExpense(userId: string, id: string, now = new Date()): Promise<ExpenseDto> {
  return db.transaction(async (tx) => {
    const current = await findOwned(userId, id, tx)
    if (!current.deletedAt) fail(409, 'NOT_DELETED', 'Khoản chi chưa bị xóa.')
    if (!isRestoreEligible(current.deletedAt, now)) fail(409, 'RESTORE_WINDOW_EXPIRED', `Đã quá ${restoreWindowDays} ngày nên không thể khôi phục.`)
    return write(tx, userId, id, 'RESTORE', toExpenseDto(current, now), { deletedAt: null }, now)
  })
}

export async function getExpenseHistory(userId: string, id: string): Promise<AuditEventDto[]> {
  await findOwned(userId, id)
  return getHistory(userId, 'EXPENSE', id)
}
