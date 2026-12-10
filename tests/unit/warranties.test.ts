import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { warrantyCreateSchema, warrantyListQuerySchema, warrantyPatchSchema } from '#shared/schemas/warranties'

const db = await useTestDb('myr-war-')
const { createUser } = await import('../../server/services/auth')
const svc = await import('../../server/services/warranties')

const owner = createUser('owner@example.test', 'x')!.id
const other = createUser('other@example.test', 'x')!.id
// 2025-03-11 00:30 in Ho Chi Minh (account default), still 2025-03-10 in UTC.
const now = new Date('2025-03-10T17:30:00Z')

function create(userId: string, overrides: Record<string, unknown> = {}) {
  return svc.createWarranty(userId, warrantyCreateSchema.parse({
    name: 'Laptop',
    category: 'Điện tử',
    purchaseDate: '2024-03-11T00:00:00',
    warrantyEndsAt: '2026-03-11T00:00:00',
    ...overrides,
  }), now)
}

function statusOf(fn: () => unknown): number | undefined {
  try {
    fn()
  } catch (error) {
    return (error as { statusCode?: number }).statusCode
  }
}

function fieldOf(fn: () => unknown): string | undefined {
  try {
    fn()
  } catch (error) {
    return (error as { data?: { details?: { path: string }[] } }).data?.details?.[0]?.path
  }
}

const list = (userId: string, query: Record<string, string> = {}) =>
  svc.listWarranties(userId, warrantyListQuerySchema.parse(query), now)

describe('validation', () => {
  it('rejects an end before purchase', () => {
    expect(fieldOf(() => create(owner, { warrantyEndsAt: '2024-03-10T23:59:59' }))).toBe('warrantyEndsAt')
  })

  it('rejects a purchase in the future of the record timezone', () => {
    expect(fieldOf(() => create(owner, { purchaseDate: '2025-03-11T01:00:00' }))).toBe('purchaseDate')
    expect(create(owner, { purchaseDate: '2025-03-11T00:15:00' }).purchaseDate).toBe('2025-03-11T00:15:00')
    expect(fieldOf(() => create(owner, { purchaseDate: '2025-03-11T00:15:00', timezone: 'UTC' }))).toBe('purchaseDate')
  })

  it('requires a currency with a price and checks precision', () => {
    expect(fieldOf(() => create(owner, { purchasePrice: '100' }))).toBe('currency')
    expect(fieldOf(() => create(owner, { purchasePrice: '1.5', currency: 'VND' }))).toBe('purchasePrice')
    expect(create(owner, { purchasePrice: '0', currency: 'USD' })).toMatchObject({ purchasePrice: '0.00', currency: 'USD' })
    expect(create(owner, { currency: 'USD' })).toMatchObject({ purchasePrice: null, currency: 'USD' })
  })

  it('validates merged values on PATCH', () => {
    const war = create(owner, { purchasePrice: '12.34', currency: 'USD' })
    expect(fieldOf(() => svc.updateWarranty(owner, war.id, { warrantyEndsAt: '2024-01-01T00:00:00' }, now))).toBe('warrantyEndsAt')
    expect(fieldOf(() => svc.updateWarranty(owner, war.id, { currency: 'VND' }, now))).toBe('purchasePrice')
    expect(fieldOf(() => svc.updateWarranty(owner, war.id, { currency: null }, now))).toBe('currency')
    expect(svc.updateWarranty(owner, war.id, warrantyPatchSchema.parse({ purchasePrice: '' }), now).purchasePrice).toBeNull()
  })
})

describe('derived state', () => {
  it.each([
    ['2025-03-10T23:59:59', 'EXPIRED'],
    ['2025-03-11T00:00:00', 'EXPIRES_TODAY'],
    ['2025-04-10T00:00:00', 'EXPIRING_SOON'],
    ['2025-04-11T00:00:00', 'UNDER_WARRANTY'],
  ])('end %s → %s in the account timezone', (warrantyEndsAt, state) => {
    expect(create(owner, { purchaseDate: '2025-01-01T00:00:00', warrantyEndsAt }).state).toBe(state)
  })

  it('uses the record timezone override', () => {
    expect(create(owner, { purchaseDate: '2025-01-01T00:00:00', warrantyEndsAt: '2025-03-10T12:00:00', timezone: 'UTC' }).state).toBe('EXPIRES_TODAY')
  })
})

describe('owner isolation', () => {
  it('hides other owners records', () => {
    const war = create(owner, { name: 'Private' })
    expect(statusOf(() => svc.getWarranty(other, war.id))).toBe(404)
    expect(statusOf(() => svc.updateWarranty(other, war.id, { name: 'x' }, now))).toBe(404)
    expect(statusOf(() => svc.deleteWarranty(other, war.id, now))).toBe(404)
    expect(statusOf(() => svc.getWarrantyHistory(other, war.id))).toBe(404)
    expect(list(other).meta.totalItems).toBe(0)
  })
})

describe('list', () => {
  const user = createUser('lister@example.test', 'x')!.id
  create(user, { name: 'Camera', purchaseDate: '2023-01-01T00:00:00', warrantyEndsAt: '2025-06-01T00:00:00', purchasePrice: '15000000', currency: 'VND' })
  create(user, { name: 'phone', purchaseDate: '2024-06-01T00:00:00', warrantyEndsAt: '2026-06-01T00:00:00', purchasePrice: '999.99', currency: 'USD' })

  it('searches, filters ranges and sorts', () => {
    expect(list(user, { search: 'PHONE' }).data.map((w) => w.name)).toEqual(['phone'])
    expect(list(user, { currency: 'VND', priceMin: '10000000' }).data.map((w) => w.name)).toEqual(['Camera'])
    expect(list(user, { endFrom: '2026-01-01T00:00:00' }).data.map((w) => w.name)).toEqual(['phone'])
    expect(list(user, { purchaseTo: '2023-12-31T23:59:59' }).data.map((w) => w.name)).toEqual(['Camera'])
    expect(list(user, { sortBy: 'name', sortOrder: 'desc' }).data.map((w) => w.name)).toEqual(['phone', 'Camera'])
  })
})

describe('delete, restore and history', () => {
  const sevenDays = 7 * 24 * 60 * 60 * 1000

  it('keeps DELETED separate from EXPIRED and restores within 7 days', () => {
    const war = create(owner, { purchaseDate: '2020-01-01T00:00:00', warrantyEndsAt: '2021-01-01T00:00:00' })
    const deleted = svc.deleteWarranty(owner, war.id, now)
    expect(deleted).toMatchObject({ state: 'EXPIRED', deletedAt: now.toISOString() })
    expect(list(owner).data.some((w) => w.id === war.id)).toBe(false)
    expect(statusOf(() => svc.updateWarranty(owner, war.id, { name: 'x' }, now))).toBe(409)
    expect(svc.restoreWarranty(owner, war.id, new Date(now.getTime() + sevenDays)).deletedAt).toBeNull()
    expect(svc.getWarrantyHistory(owner, war.id).map((e) => e.action)).toEqual(['RESTORE', 'DELETE', 'CREATE'])
  })

  it('keeps expired deletions readable but not restorable', () => {
    const war = create(owner, { name: 'Old' })
    svc.deleteWarranty(owner, war.id, now)
    const later = new Date(now.getTime() + sevenDays + 1)
    expect(statusOf(() => svc.restoreWarranty(owner, war.id, later))).toBe(409)
    expect(svc.getWarranty(owner, war.id, later)).toMatchObject({ name: 'Old', restorableUntil: null })
  })
})
