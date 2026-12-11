import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { subscriptionCreateSchema, subscriptionListQuerySchema, subscriptionPatchSchema } from '#shared/schemas/subscriptions'

const db = await useTestDb()
const { createUser } = await import('../../server/services/auth')
const svc = await import('../../server/services/subscriptions')

const owner = (await createUser('owner@example.test', 'x'))!.id
const other = (await createUser('other@example.test', 'x'))!.id
// 2025-03-20 17:00 in Ho Chi Minh (account default timezone).
const now = new Date('2025-03-20T10:00:00Z')

function create(userId: string, overrides: Record<string, unknown> = {}) {
  const input = subscriptionCreateSchema.parse({
    name: 'Music',
    amount: '59000',
    currency: 'VND',
    billingCycle: 'MONTHLY',
    nextBillingDate: '2025-03-31T09:00:00',
    ...overrides,
  })
  return svc.createSubscription(userId, input, now)
}

async function statusOf(fn: () => unknown): Promise<number | undefined> {
  try {
    await fn()
  } catch (error) {
    return (error as { statusCode?: number }).statusCode
  }
}

const list = (userId: string, query: Record<string, string> = {}) =>
  svc.listSubscriptions(userId, subscriptionListQuerySchema.parse(query), now)

describe('schemas', () => {
  it('rejects UTC offsets as timezone and keeps PATCH free of defaults', () => {
    expect(subscriptionCreateSchema.safeParse({ name: 'a', amount: '1', currency: 'VND', billingCycle: 'MONTHLY', nextBillingDate: '2025-01-01T00:00:00', timezone: '+07:00' }).success).toBe(false)
    expect(subscriptionPatchSchema.parse({ name: 'x' })).toEqual({ name: 'x' })
  })

  it('requires a currency for price-range filters and caps page size', () => {
    expect(subscriptionListQuerySchema.safeParse({ amountMin: '1' }).success).toBe(false)
    expect(subscriptionListQuerySchema.safeParse({ limit: '101' }).success).toBe(false)
  })
})

describe('create', () => {
  it('stores exact minor units and returns decimal strings', async () => {
    const sub = await create(owner, { amount: '12.34', currency: 'USD' })
    expect(sub).toMatchObject({ amount: '12.34', currency: 'USD', status: 'ACTIVE', reminderDays: 7, timezone: null })
  })

  it('rejects precision beyond the currency', async () => {
    expect(await statusOf(() => create(owner, { amount: '12.345', currency: 'USD' }))).toBe(400)
    expect(await statusOf(() => create(owner, { amount: '1.5', currency: 'VND' }))).toBe(400)
  })

  it('rejects a start datetime in the future of the record timezone', async () => {
    expect(await statusOf(() => create(owner, { startedAt: '2025-03-20T17:30:00' }))).toBe(400)
    expect((await create(owner, { startedAt: '2025-03-20T16:30:00' })).startedAt).toBe('2025-03-20T16:30:00')
    // Same wall-clock is still in the future for UTC (10:00 now).
    expect(await statusOf(() => create(owner, { startedAt: '2025-03-20T16:30:00', timezone: 'UTC' }))).toBe(400)
  })
})

describe('owner isolation', async () => {
  const sub = await create(owner, { name: 'Private' })

  it('hides other owners records as not found', async () => {
    expect(await statusOf(() => svc.getSubscription(other, sub.id))).toBe(404)
    expect(await statusOf(() => svc.updateSubscription(other, sub.id, { name: 'x' }, now))).toBe(404)
    expect(await statusOf(() => svc.renewSubscription(other, sub.id, undefined, now))).toBe(404)
    expect(await statusOf(() => svc.deleteSubscription(other, sub.id, now))).toBe(404)
    expect(await statusOf(() => svc.getSubscriptionHistory(other, sub.id))).toBe(404)
    expect((await list(other)).meta.totalItems).toBe(0)
    expect((await svc.getSubscription(owner, sub.id)).name).toBe('Private')
  })
})

describe('list', async () => {
  const user = (await createUser('lister@example.test', 'x'))!.id
  await create(user, { name: 'Alpha Cloud', amount: '100000', nextBillingDate: '2025-04-01T00:00:00', startedAt: '2024-01-01T00:00:00' })
  await create(user, { name: 'beta music', amount: '5.00', currency: 'USD', nextBillingDate: '2025-04-10T00:00:00' })
  await create(user, { name: 'Gamma', amount: '300000', status: 'PAUSED', nextBillingDate: '2025-05-01T00:00:00' })

  it('searches names case-insensitively and filters by status', async () => {
    expect((await list(user, { search: 'MUSIC' })).data.map((s) => s.name)).toEqual(['beta music'])
    expect((await list(user, { status: 'PAUSED' })).data.map((s) => s.name)).toEqual(['Gamma'])
  })

  it('filters price ranges within one currency', async () => {
    expect((await list(user, { currency: 'VND', amountMin: '150000' })).data.map((s) => s.name)).toEqual(['Gamma'])
    expect((await list(user, { currency: 'USD', amountMax: '5' })).data.map((s) => s.name)).toEqual(['beta music'])
  })

  it('filters due and start ranges', async () => {
    expect((await list(user, { dueFrom: '2025-04-05T00:00:00', dueTo: '2025-04-30T23:59:59' })).data.map((s) => s.name)).toEqual(['beta music'])
    expect((await list(user, { startTo: '2024-12-31T23:59:59' })).data.map((s) => s.name)).toEqual(['Alpha Cloud'])
  })

  it('sorts and paginates', async () => {
    const page = await list(user, { sortBy: 'name', sortOrder: 'desc', limit: '2', page: '2' })
    expect(page.meta).toEqual({ page: 2, limit: 2, totalItems: 3, totalPages: 2 })
    expect(page.data.map((s) => s.name)).toEqual(['Alpha Cloud'])
  })
})

describe('update', () => {
  it('changes only supplied fields', async () => {
    const sub = await create(owner, { status: 'PAUSED', reminderDays: 3 })
    const updated = await svc.updateSubscription(owner, sub.id, subscriptionPatchSchema.parse({ name: 'Renamed' }), now)
    expect(updated).toMatchObject({ name: 'Renamed', status: 'PAUSED', reminderDays: 3 })
  })

  it('re-validates the amount when only the currency changes', async () => {
    const sub = await create(owner, { amount: '12.34', currency: 'USD' })
    expect(await statusOf(() => svc.updateSubscription(owner, sub.id, { currency: 'VND' }, now))).toBe(400)
    expect((await svc.updateSubscription(owner, sub.id, { currency: 'EUR' }, now)).amount).toBe('12.34')
  })
})

describe('renew', () => {
  it('advances from the due date when renewed early, clamping month end', async () => {
    const sub = await create(owner, { nextBillingDate: '2025-03-31T09:00:00' })
    expect((await svc.renewSubscription(owner, sub.id, '2025-03-20T08:00:00', now)).nextBillingDate).toBe('2025-04-30T09:00:00')
  })

  it('advances from the renewal time when overdue, defaulting to now in the record timezone', async () => {
    const sub = await create(owner, { nextBillingDate: '2025-03-01T09:00:00', billingCycle: 'YEARLY' })
    expect((await svc.renewSubscription(owner, sub.id, undefined, now)).nextBillingDate).toBe('2026-03-20T17:00:00')
  })

  it('restores the start day after a month-end clamp', async () => {
    const sub = await create(owner, { startedAt: '2025-01-31T09:00:00', nextBillingDate: '2025-04-30T09:00:00' })
    expect((await svc.renewSubscription(owner, sub.id, '2025-03-20T08:00:00', now)).nextBillingDate).toBe('2025-05-31T09:00:00')
  })

  it('rejects a renewal time in the future', async () => {
    const sub = await create(owner, { nextBillingDate: '2025-04-01T09:00:00' })
    expect(await statusOf(() => svc.renewSubscription(owner, sub.id, '2025-03-21T09:00:00', now))).toBe(400)
  })

  it('judges "future" in the record timezone and accepts exactly now', async () => {
    // now is 10:00 UTC (17:00 in the account timezone): 16:30 is past for the account but future for a UTC record.
    const sub = await create(owner, { timezone: 'UTC', nextBillingDate: '2025-04-01T09:00:00' })
    expect(await statusOf(() => svc.renewSubscription(owner, sub.id, '2025-03-20T16:30:00', now))).toBe(400)
    expect((await svc.renewSubscription(owner, sub.id, '2025-03-20T10:00:00', now)).nextBillingDate).toBe('2025-05-01T09:00:00')
  })

  it('only renews ACTIVE subscriptions', async () => {
    for (const status of ['CANCELLED', 'PAUSED']) {
      const sub = await create(owner, { status })
      expect(await statusOf(() => svc.renewSubscription(owner, sub.id, undefined, now))).toBe(409)
    }
  })
})

describe('delete, restore and history', async () => {
  const user = (await createUser('deleter@example.test', 'x'))!.id
  const sevenDays = 7 * 24 * 60 * 60 * 1000

  it('soft-deletes, restores within 7 days, and records every step', async () => {
    const sub = await create(user, { name: 'Temp' })
    await svc.deleteSubscription(user, sub.id, now)
    expect((await list(user)).data).toEqual([])
    expect((await list(user, { deleted: 'true' })).data[0]?.restorableUntil).toBe(new Date(now.getTime() + sevenDays).toISOString())
    expect(await statusOf(() => svc.updateSubscription(user, sub.id, { name: 'x' }, now))).toBe(409)

    const restored = await svc.restoreSubscription(user, sub.id, new Date(now.getTime() + sevenDays))
    expect(restored.deletedAt).toBeNull()
    expect((await svc.getSubscriptionHistory(user, sub.id)).map((e) => e.action)).toEqual(['RESTORE', 'DELETE', 'CREATE'])
  })

  it('keeps expired deletions readable but not restorable', async () => {
    const sub = await create(user, { name: 'Old' })
    await svc.deleteSubscription(user, sub.id, now)
    const later = new Date(now.getTime() + sevenDays + 1)
    expect(await statusOf(() => svc.restoreSubscription(user, sub.id, later))).toBe(409)
    expect(await svc.getSubscription(user, sub.id, later)).toMatchObject({ name: 'Old', restorableUntil: null })
    expect((await svc.getSubscriptionHistory(user, sub.id))[0]).toMatchObject({ action: 'DELETE', before: { deletedAt: null } })
  })
})
