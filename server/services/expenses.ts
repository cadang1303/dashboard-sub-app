import { and, count, desc, eq, isNotNull, isNull, sql, type SQL } from 'drizzle-orm'
import type { AuditEventDto, ExpenseDto, Paginated } from '#shared/types/domain'
import type { ExpenseCreateInput, ExpenseListQuery, ExpensePatchInput } from '#shared/schemas/expenses'
import { db } from '../database'
import { expenses } from '../database/schema'
import { isRestoreEligible } from '../utils/date'
import { minorUnitsToDecimalString } from '../utils/money'
import { fail } from '../utils/errors'
import { accountTimezone, assertNotFuture, audit, getHistory, restoreWindowMs, toMinor, type AuditAction, type Tx } from './records'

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
    restorableUntil: deletedAt && isRestoreEligible(deletedAt, now)
      ? new Date(deletedAt.getTime() + restoreWindowMs).toISOString()
      : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function findOwned(userId: string, id: string): Row {
  return db.select().from(expenses)
    .where(and(eq(expenses.id, id), eq(expenses.userId, userId))).get()
    ?? fail(404, 'NOT_FOUND', 'Không tìm thấy khoản chi.')
}

function findEditable(userId: string, id: string): Row {
  const row = findOwned(userId, id)
  if (row.deletedAt) fail(409, 'RECORD_DELETED', 'Khoản chi đã bị xóa; khôi phục trước khi thay đổi.')
  return row
}

function write(tx: Tx, userId: string, id: string, action: AuditAction, before: ExpenseDto | null, set: Partial<typeof expenses.$inferInsert>, now: Date): ExpenseDto {
  const row = tx.update(expenses).set({ ...set, updatedAt: now })
    .where(and(eq(expenses.id, id), eq(expenses.userId, userId))).returning().get()!
  const after = toExpenseDto(row, now)
  audit(tx, userId, 'EXPENSE', id, action, before, after, now)
  return after
}

export function listExpenses(userId: string, query: ExpenseListQuery, now = new Date()): Paginated<ExpenseDto> {
  const t = expenses
  const filters: (SQL | undefined)[] = [
    eq(t.userId, userId),
    query.deleted ? isNotNull(t.deletedAt) : isNull(t.deletedAt),
    // shortcut: SQLite lower() folds ASCII only; add a normalized name column if users report misses.
    query.search ? sql`instr(lower(${t.name}), lower(${query.search})) > 0` : undefined,
    query.month ? sql`substr(${t.spentAt}, 1, 7) = ${query.month}` : undefined,
  ]
  const where = and(...filters.filter(Boolean))
  const totalItems = db.select({ n: count() }).from(t).where(where).get()?.n ?? 0
  const rows = db.select().from(t).where(where)
    .orderBy(desc(t.spentAt), desc(t.createdAt))
    .limit(query.limit).offset((query.page - 1) * query.limit)
    .all()
  return {
    data: rows.map((row) => toExpenseDto(row, now)),
    meta: { page: query.page, limit: query.limit, totalItems, totalPages: Math.ceil(totalItems / query.limit) },
  }
}

export function getExpense(userId: string, id: string, now = new Date()): ExpenseDto {
  return toExpenseDto(findOwned(userId, id), now)
}

export function createExpense(userId: string, input: ExpenseCreateInput, now = new Date()): ExpenseDto {
  const { amount, ...fields } = input
  assertNotFuture('spentAt', input.spentAt, input.timezone ?? accountTimezone(userId), now, 'Ngày chi không được ở tương lai.')
  const amountMinor = toMinor(amount, input.currency)
  return db.transaction((tx) => {
    const row = tx.insert(expenses).values({ ...fields, amountMinor, userId, createdAt: now, updatedAt: now }).returning().get()
    const dto = toExpenseDto(row, now)
    audit(tx, userId, 'EXPENSE', row.id, 'CREATE', null, dto, now)
    return dto
  })
}

export function updateExpense(userId: string, id: string, patch: ExpensePatchInput, now = new Date()): ExpenseDto {
  const current = findEditable(userId, id)
  const before = toExpenseDto(current, now)
  const { amount, ...fields } = patch
  const timezone = (patch.timezone === undefined ? current.timezone : patch.timezone) ?? accountTimezone(userId)
  assertNotFuture('spentAt', patch.spentAt ?? current.spentAt, timezone, now, 'Ngày chi không được ở tương lai.')
  const amountMinor = toMinor(amount ?? before.amount, patch.currency ?? current.currency)
  return db.transaction((tx) => write(tx, userId, id, 'UPDATE', before, { ...fields, amountMinor }, now))
}

export function deleteExpense(userId: string, id: string, now = new Date()): ExpenseDto {
  const before = toExpenseDto(findEditable(userId, id), now)
  return db.transaction((tx) => write(tx, userId, id, 'DELETE', before, { deletedAt: now }, now))
}

export function restoreExpense(userId: string, id: string, now = new Date()): ExpenseDto {
  const current = findOwned(userId, id)
  if (!current.deletedAt) fail(409, 'NOT_DELETED', 'Khoản chi chưa bị xóa.')
  if (!isRestoreEligible(current.deletedAt, now)) fail(409, 'RESTORE_WINDOW_EXPIRED', 'Đã quá 7 ngày nên không thể khôi phục.')
  return db.transaction((tx) => write(tx, userId, id, 'RESTORE', toExpenseDto(current, now), { deletedAt: null }, now))
}

export function getExpenseHistory(userId: string, id: string): AuditEventDto[] {
  findOwned(userId, id)
  return getHistory(userId, 'EXPENSE', id)
}
