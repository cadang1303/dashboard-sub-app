import { and, asc, count, desc, eq, gte, isNotNull, isNull, lte, sql, type SQL } from 'drizzle-orm'
import { restoreWindowDays } from '#shared/constants'
import type { AuditEventDto, Paginated, WarrantyDto } from '#shared/types/domain'
import type { WarrantyCreateInput, WarrantyListQuery, WarrantyPatchInput } from '#shared/schemas/warranties'
import { db } from '../database'
import { warranties } from '../database/schema'
import { getWarrantyState, isRestoreEligible, restorableUntil } from '../utils/date'
import { minorUnitsToDecimalString } from '../utils/money'
import { fail, invalidField } from '../utils/errors'
import { accountTimezone, assertNotFuture, audit, getHistory, toMinor, type AuditAction, type Tx } from './records'

type Row = typeof warranties.$inferSelect

export function toWarrantyDto(row: Row, timezone: string, now = new Date()): WarrantyDto {
  const deletedAt = row.deletedAt
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    brand: row.brand,
    model: row.model,
    seller: row.seller,
    serialNumber: row.serialNumber,
    purchaseDate: row.purchaseDate,
    warrantyEndsAt: row.warrantyEndsAt,
    timezone: row.timezone,
    purchasePrice: row.purchasePriceMinor === null || !row.currency
      ? null
      : minorUnitsToDecimalString(row.purchasePriceMinor, row.currency),
    currency: row.currency,
    notes: row.notes,
    state: getWarrantyState(row.warrantyEndsAt, now, row.timezone ?? timezone),
    deletedAt: deletedAt?.toISOString() ?? null,
    restorableUntil: restorableUntil(deletedAt, now),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function findOwned(userId: string, id: string): Row {
  return db.select().from(warranties)
    .where(and(eq(warranties.id, id), eq(warranties.userId, userId))).get()
    ?? fail(404, 'NOT_FOUND', 'Không tìm thấy bảo hành.')
}

function findEditable(userId: string, id: string): Row {
  const row = findOwned(userId, id)
  if (row.deletedAt) fail(409, 'RECORD_DELETED', 'Bảo hành đã bị xóa; khôi phục trước khi thay đổi.')
  return row
}

/** Validates the merged record (create or patch) and returns the stored price. */
function validate(values: { purchaseDate: string, warrantyEndsAt: string, purchasePrice: string | null, currency: string | null, timezone: string }, now: Date): bigint | null {
  assertNotFuture('purchaseDate', values.purchaseDate, values.timezone, now, 'Ngày mua không được ở tương lai.')
  if (values.warrantyEndsAt < values.purchaseDate) invalidField('warrantyEndsAt', 'Ngày hết bảo hành không được trước ngày mua.')
  if (values.purchasePrice === null) return null
  if (!values.currency) invalidField('currency', 'Chọn tiền tệ cho giá mua.')
  return toMinor(values.purchasePrice, values.currency, 'purchasePrice')
}

function write(tx: Tx, userId: string, id: string, action: AuditAction, before: WarrantyDto | null, set: Partial<typeof warranties.$inferInsert>, timezone: string, now: Date): WarrantyDto {
  const row = tx.update(warranties).set({ ...set, updatedAt: now })
    .where(and(eq(warranties.id, id), eq(warranties.userId, userId))).returning().get()!
  const after = toWarrantyDto(row, timezone, now)
  audit(tx, userId, 'WARRANTY', id, action, before, after, now)
  return after
}

export function listWarranties(userId: string, query: WarrantyListQuery, now = new Date()): Paginated<WarrantyDto> {
  const t = warranties
  const filters: (SQL | undefined)[] = [
    eq(t.userId, userId),
    query.deleted ? isNotNull(t.deletedAt) : isNull(t.deletedAt),
    // shortcut: SQLite lower() folds ASCII only; add a normalized name column if users report misses.
    query.search ? sql`instr(lower(${t.name}), lower(${query.search})) > 0` : undefined,
    query.currency ? eq(t.currency, query.currency) : undefined,
    query.priceMin && query.currency ? gte(t.purchasePriceMinor, toMinor(query.priceMin, query.currency, 'priceMin')) : undefined,
    query.priceMax && query.currency ? lte(t.purchasePriceMinor, toMinor(query.priceMax, query.currency, 'priceMax')) : undefined,
    query.endFrom ? gte(t.warrantyEndsAt, query.endFrom) : undefined,
    query.endTo ? lte(t.warrantyEndsAt, query.endTo) : undefined,
    query.purchaseFrom ? gte(t.purchaseDate, query.purchaseFrom) : undefined,
    query.purchaseTo ? lte(t.purchaseDate, query.purchaseTo) : undefined,
  ]
  const where = and(...filters.filter(Boolean))
  const order = query.sortOrder === 'desc' ? desc : asc
  const sortColumn = { warrantyEndsAt: t.warrantyEndsAt, name: sql`${t.name} COLLATE NOCASE`, createdAt: t.createdAt }[query.sortBy]
  const timezone = accountTimezone(userId)

  const totalItems = db.select({ n: count() }).from(t).where(where).get()?.n ?? 0
  const rows = db.select().from(t).where(where)
    .orderBy(order(sortColumn), asc(t.id))
    .limit(query.limit).offset((query.page - 1) * query.limit)
    .all()

  return {
    data: rows.map((row) => toWarrantyDto(row, timezone, now)),
    meta: { page: query.page, limit: query.limit, totalItems, totalPages: Math.ceil(totalItems / query.limit) },
  }
}

export function getWarranty(userId: string, id: string, now = new Date()): WarrantyDto {
  return toWarrantyDto(findOwned(userId, id), accountTimezone(userId), now)
}

export function createWarranty(userId: string, input: WarrantyCreateInput, now = new Date()): WarrantyDto {
  const timezone = accountTimezone(userId)
  const { purchasePrice = null, currency = null, ...fields } = input
  const purchasePriceMinor = validate({ ...input, purchasePrice, currency, timezone: input.timezone ?? timezone }, now)

  return db.transaction((tx) => {
    const row = tx.insert(warranties)
      .values({ ...fields, currency, purchasePriceMinor, userId, createdAt: now, updatedAt: now })
      .returning().get()
    const dto = toWarrantyDto(row, timezone, now)
    audit(tx, userId, 'WARRANTY', row.id, 'CREATE', null, dto, now)
    return dto
  })
}

export function updateWarranty(userId: string, id: string, patch: WarrantyPatchInput, now = new Date()): WarrantyDto {
  const current = findEditable(userId, id)
  const timezone = accountTimezone(userId)
  const before = toWarrantyDto(current, timezone, now)
  const { purchasePrice, ...fields } = patch
  const merged = {
    purchaseDate: patch.purchaseDate ?? current.purchaseDate,
    warrantyEndsAt: patch.warrantyEndsAt ?? current.warrantyEndsAt,
    purchasePrice: purchasePrice === undefined ? before.purchasePrice : purchasePrice,
    currency: patch.currency === undefined ? current.currency : patch.currency,
    timezone: (patch.timezone === undefined ? current.timezone : patch.timezone) ?? timezone,
  }
  const purchasePriceMinor = validate(merged, now)
  return db.transaction((tx) => write(tx, userId, id, 'UPDATE', before, { ...fields, purchasePriceMinor }, timezone, now))
}

/** Soft delete only; DELETED is a lifecycle flag separate from the derived EXPIRED state. */
export function deleteWarranty(userId: string, id: string, now = new Date()): WarrantyDto {
  const timezone = accountTimezone(userId)
  const before = toWarrantyDto(findEditable(userId, id), timezone, now)
  return db.transaction((tx) => write(tx, userId, id, 'DELETE', before, { deletedAt: now }, timezone, now))
}

export function restoreWarranty(userId: string, id: string, now = new Date()): WarrantyDto {
  const current = findOwned(userId, id)
  if (!current.deletedAt) fail(409, 'NOT_DELETED', 'Bảo hành chưa bị xóa.')
  if (!isRestoreEligible(current.deletedAt, now)) fail(409, 'RESTORE_WINDOW_EXPIRED', `Đã quá ${restoreWindowDays} ngày nên không thể khôi phục.`)
  const timezone = accountTimezone(userId)
  const before = toWarrantyDto(current, timezone, now)
  return db.transaction((tx) => write(tx, userId, id, 'RESTORE', before, { deletedAt: null }, timezone, now))
}

export function getWarrantyHistory(userId: string, id: string): AuditEventDto[] {
  findOwned(userId, id)
  return getHistory(userId, 'WARRANTY', id)
}
