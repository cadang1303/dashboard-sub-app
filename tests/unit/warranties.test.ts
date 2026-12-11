import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { warrantyCreateSchema, warrantyListQuerySchema, warrantyPatchSchema } from '#shared/schemas/warranties'

const db = await useTestDb()
const { createUser } = await import('../../server/services/auth')
const svc = await import('../../server/services/warranties')

const owner = (await createUser('owner@example.test', 'x'))!.id
const other = (await createUser('other@example.test', 'x'))!.id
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

async function statusOf(fn: () => unknown): Promise<number | undefined> {
  try {
    await fn()
  } catch (error) {
    return (error as { statusCode?: number }).statusCode
  }
}

async function fieldOf(fn: () => unknown): Promise<string | undefined> {
  try {
    await fn()
  } catch (error) {
    return (error as { data?: { details?: { path: string }[] } }).data?.details?.[0]?.path
  }
}

const list = (userId: string, query: Record<string, string> = {}) =>
  svc.listWarranties(userId, warrantyListQuerySchema.parse(query), now)

describe('validation', () => {
  it('rejects an end before purchase', async () => {
    expect(await fieldOf(() => create(owner, { warrantyEndsAt: '2024-03-10T23:59:59' }))).toBe('warrantyEndsAt')
  })

  it('rejects a purchase in the future of the record timezone', async () => {
    expect(await fieldOf(() => create(owner, { purchaseDate: '2025-03-11T01:00:00' }))).toBe('purchaseDate')
    expect((await create(owner, { purchaseDate: '2025-03-11T00:15:00' })).purchaseDate).toBe('2025-03-11T00:15:00')
    expect(await fieldOf(() => create(owner, { purchaseDate: '2025-03-11T00:15:00', timezone: 'UTC' }))).toBe('purchaseDate')
  })

  it('requires a currency with a price and checks precision', async () => {
    expect(await fieldOf(() => create(owner, { purchasePrice: '100' }))).toBe('currency')
    expect(await fieldOf(() => create(owner, { purchasePrice: '1.5', currency: 'VND' }))).toBe('purchasePrice')
    expect(await create(owner, { purchasePrice: '0', currency: 'USD' })).toMatchObject({ purchasePrice: '0.00', currency: 'USD' })
    expect(await create(owner, { currency: 'USD' })).toMatchObject({ purchasePrice: null, currency: 'USD' })
  })

  it('validates merged values on PATCH', async () => {
    const war = await create(owner, { purchasePrice: '12.34', currency: 'USD' })
    expect(await fieldOf(() => svc.updateWarranty(owner, war.id, { warrantyEndsAt: '2024-01-01T00:00:00' }, now))).toBe('warrantyEndsAt')
    expect(await fieldOf(() => svc.updateWarranty(owner, war.id, { currency: 'VND' }, now))).toBe('purchasePrice')
    expect(await fieldOf(() => svc.updateWarranty(owner, war.id, { currency: null }, now))).toBe('currency')
    expect((await svc.updateWarranty(owner, war.id, warrantyPatchSchema.parse({ purchasePrice: '' }), now)).purchasePrice).toBeNull()
  })
})

describe('derived state', () => {
  it.each([
    ['2025-03-10T23:59:59', 'EXPIRED'],
    ['2025-03-11T00:00:00', 'EXPIRES_TODAY'],
    ['2025-04-10T00:00:00', 'EXPIRING_SOON'],
    ['2025-04-11T00:00:00', 'UNDER_WARRANTY'],
  ])('end %s → %s in the account timezone', async (warrantyEndsAt, state) => {
    expect((await create(owner, { purchaseDate: '2025-01-01T00:00:00', warrantyEndsAt })).state).toBe(state)
  })

  it('uses the record timezone override', async () => {
    expect((await create(owner, { purchaseDate: '2025-01-01T00:00:00', warrantyEndsAt: '2025-03-10T12:00:00', timezone: 'UTC' })).state).toBe('EXPIRES_TODAY')
  })
})

describe('owner isolation', () => {
  it('hides other owners records', async () => {
    const war = await create(owner, { name: 'Private' })
    expect(await statusOf(() => svc.getWarranty(other, war.id))).toBe(404)
    expect(await statusOf(() => svc.updateWarranty(other, war.id, { name: 'x' }, now))).toBe(404)
    expect(await statusOf(() => svc.deleteWarranty(other, war.id, now))).toBe(404)
    expect(await statusOf(() => svc.getWarrantyHistory(other, war.id))).toBe(404)
    expect((await list(other)).meta.totalItems).toBe(0)
  })
})

describe('list', async () => {
  const user = (await createUser('lister@example.test', 'x'))!.id
  await create(user, { name: 'Camera', purchaseDate: '2023-01-01T00:00:00', warrantyEndsAt: '2025-06-01T00:00:00', purchasePrice: '15000000', currency: 'VND' })
  await create(user, { name: 'phone', purchaseDate: '2024-06-01T00:00:00', warrantyEndsAt: '2026-06-01T00:00:00', purchasePrice: '999.99', currency: 'USD' })

  it('searches, filters ranges and sorts', async () => {
    expect((await list(user, { search: 'PHONE' })).data.map((w) => w.name)).toEqual(['phone'])
    expect((await list(user, { currency: 'VND', priceMin: '10000000' })).data.map((w) => w.name)).toEqual(['Camera'])
    expect((await list(user, { endFrom: '2026-01-01T00:00:00' })).data.map((w) => w.name)).toEqual(['phone'])
    expect((await list(user, { purchaseTo: '2023-12-31T23:59:59' })).data.map((w) => w.name)).toEqual(['Camera'])
    expect((await list(user, { sortBy: 'name', sortOrder: 'desc' })).data.map((w) => w.name)).toEqual(['phone', 'Camera'])
  })
})

describe('delete, restore and history', () => {
  const sevenDays = 7 * 24 * 60 * 60 * 1000

  it('keeps DELETED separate from EXPIRED and restores within 7 days', async () => {
    const war = await create(owner, { purchaseDate: '2020-01-01T00:00:00', warrantyEndsAt: '2021-01-01T00:00:00' })
    const deleted = await svc.deleteWarranty(owner, war.id, now)
    expect(deleted).toMatchObject({ state: 'EXPIRED', deletedAt: now.toISOString() })
    expect((await list(owner)).data.some((w) => w.id === war.id)).toBe(false)
    expect(await statusOf(() => svc.updateWarranty(owner, war.id, { name: 'x' }, now))).toBe(409)
    expect((await svc.restoreWarranty(owner, war.id, new Date(now.getTime() + sevenDays))).deletedAt).toBeNull()
    expect((await svc.getWarrantyHistory(owner, war.id)).map((e) => e.action)).toEqual(['RESTORE', 'DELETE', 'CREATE'])
  })

  it('keeps expired deletions readable but not restorable', async () => {
    const war = await create(owner, { name: 'Old' })
    await svc.deleteWarranty(owner, war.id, now)
    const later = new Date(now.getTime() + sevenDays + 1)
    expect(await statusOf(() => svc.restoreWarranty(owner, war.id, later))).toBe(409)
    expect(await svc.getWarranty(owner, war.id, later)).toMatchObject({ name: 'Old', restorableUntil: null })
  })
})
