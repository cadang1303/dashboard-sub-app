import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { subscriptionCreateSchema } from '#shared/schemas/subscriptions'
import { warrantyCreateSchema } from '#shared/schemas/warranties'

const db = await useTestDb()
const { createUser } = await import('../../server/services/auth')
const subs = await import('../../server/services/subscriptions')
const wars = await import('../../server/services/warranties')
const fx = await import('../../server/services/exchange-rates')
const { getUpcoming } = await import('../../server/services/upcoming')
const { getDashboardSummary } = await import('../../server/services/dashboard')

// 2025-03-20 17:00 in Ho Chi Minh.
const now = new Date('2025-03-20T10:00:00Z')
const offline = async (): Promise<unknown> => {
  throw new Error('offline')
}

const addSub = (userId: string, o: Record<string, unknown>) => subs.createSubscription(userId, subscriptionCreateSchema.parse({
  name: 'S', amount: '100000', currency: 'VND', billingCycle: 'MONTHLY', nextBillingDate: '2025-03-25T00:00:00', reminderDays: 7, ...o,
}), now)
const addWar = (userId: string, o: Record<string, unknown>) => wars.createWarranty(userId, warrantyCreateSchema.parse({
  name: 'W', category: 'Điện tử', purchaseDate: '2024-01-01T00:00:00', warrantyEndsAt: '2026-01-01T00:00:00', ...o,
}), now)
const names = (items: { name: string }[]) => items.map((item) => item.name)

describe('upcoming', async () => {
  const user = (await createUser('up@example.test', 'x'))!.id
  const other = (await createUser('other@example.test', 'x'))!.id
  await addSub(other, { name: 'Not mine', nextBillingDate: '2025-03-20T09:00:00' })
  await addSub(user, { name: 'Overdue', nextBillingDate: '2025-03-19T09:00:00' })
  await addSub(user, { name: 'Today cheap', nextBillingDate: '2025-03-20T09:00:00', amount: '1000' })
  await addSub(user, { name: 'Today pricey', nextBillingDate: '2025-03-20T09:00:00', amount: '900000' })
  await addSub(user, { name: 'Soon', nextBillingDate: '2025-03-25T00:00:00' })
  await addSub(user, { name: 'Outside window', nextBillingDate: '2025-04-30T00:00:00' })
  await addSub(user, { name: 'Paused', nextBillingDate: '2025-03-19T00:00:00', status: 'PAUSED' })
  const deleted = await addSub(user, { name: 'Deleted', nextBillingDate: '2025-03-19T00:00:00' })
  await subs.deleteSubscription(user, deleted.id, now)
  await addWar(user, { name: 'Expiring', warrantyEndsAt: '2025-04-01T00:00:00' })
  await addWar(user, { name: 'Expired old', warrantyEndsAt: '2024-06-01T00:00:00' })
  await addWar(user, { name: 'Expired recent', warrantyEndsAt: '2025-03-01T00:00:00' })
  await addWar(user, { name: 'Fine', warrantyEndsAt: '2027-01-01T00:00:00' })

  it('groups owner-scoped ACTIVE subscriptions and warranties into sections', async () => {
    const result = await getUpcoming(user, now, offline)
    expect(names(result.overdue)).toEqual(['Overdue'])
    expect(names(result.dueToday)).toEqual(['Today pricey', 'Today cheap'])
    expect(names(result.upcoming)).toEqual(['Soon'])
    expect(names(result.warrantiesExpiring)).toEqual(['Expiring'])
    expect(names(result.warrantiesExpired)).toEqual(['Expired recent', 'Expired old'])
  })

  it('breaks same-instant ties by converted price, unknown prices last', async () => {
    const tie = (await createUser('tie@example.test', 'x'))!.id
    const at = '2025-03-23T00:00:00'
    await addSub(tie, { name: 'No rate', nextBillingDate: at, amount: '99999', currency: 'JPY' })
    await addSub(tie, { name: 'Cheap', nextBillingDate: at, amount: '1000' })
    await addSub(tie, { name: 'Pricey', nextBillingDate: at, amount: '900000' })
    expect(names((await getUpcoming(tie, now, offline)).upcoming)).toEqual(['Pricey', 'Cheap', 'No rate'])
  })

  it('orders by the real instant across record timezones', async () => {
    const tz = (await createUser('tz@example.test', 'x'))!.id
    // 08:00 in Ho Chi Minh is 01:00 UTC, earlier than 05:00 UTC.
    await addSub(tz, { name: 'UTC 05:00', nextBillingDate: '2025-03-22T05:00:00', timezone: 'UTC' })
    await addSub(tz, { name: 'HCM 08:00', nextBillingDate: '2025-03-22T08:00:00' })
    expect(names((await getUpcoming(tz, now, offline)).upcoming)).toEqual(['HCM 08:00', 'UTC 05:00'])
  })

  it('shows original and converted amounts with the rate used', async () => {
    const fxUser = (await createUser('fx@example.test', 'x'))!.id
    fx.resetProviderBackoff()
    await fx.getRates('VND', ['USD'], now, async () => ({ vnd: { usd: 0.00004 } }))
    await addSub(fxUser, { name: 'Cloud', amount: '5.99', currency: 'USD', nextBillingDate: '2025-03-22T00:00:00' })
    const [item] = (await getUpcoming(fxUser, now, offline)).upcoming
    expect(item).toMatchObject({ amount: '5.99', currency: 'USD', converted: { amount: '149750', currency: 'VND', rate: '25000' } })
  })
})

describe('dashboard summary', () => {
  it('returns an empty but complete summary for a new account', async () => {
    const empty = (await createUser('empty@example.test', 'x'))!.id
    expect(await getDashboardSummary(empty, now, offline)).toMatchObject({
      activeSubscriptions: 0, warrantiesExpiringSoon: 0, preview: [], previewTotal: 0, categories: [], activity: [],
      budget: { total: '0', status: 'NO_CAP' },
    })
  })

  it('caps the preview at three items and keeps the full count', async () => {
    const user = (await createUser('dash@example.test', 'x'))!.id
    for (const [name, day] of [['A', '21'], ['B', '22'], ['C', '23'], ['D', '24']]) {
      await addSub(user, { name, nextBillingDate: `2025-03-${day}T00:00:00`, category: name === 'D' ? 'Cloud' : null })
    }
    await addSub(user, { name: 'Paused', status: 'PAUSED' })
    await addWar(user, { name: 'Expiring', warrantyEndsAt: '2025-03-21T12:00:00' })
    const summary = await getDashboardSummary(user, now, offline)
    expect(names(summary.preview)).toEqual(['A', 'Expiring', 'B'])
    expect(summary).toMatchObject({ previewTotal: 5, activeSubscriptions: 4, warrantiesExpiringSoon: 1 })
    expect(summary.categories).toEqual([
      { label: 'Chưa phân nhóm', amount: '300000', percent: 75 },
      { label: 'Cloud', amount: '100000', percent: 25 },
    ])
    expect(summary.activity[0]).toMatchObject({ action: 'CREATE', entityType: 'WARRANTY', name: 'Expiring' })
  })

  it('rounds category percents half-up and leaves out currencies without a rate', async () => {
    const user = (await createUser('cats@example.test', 'x'))!.id
    for (const category of ['A', 'B', 'C']) await addSub(user, { category })
    await addSub(user, { category: 'No rate', amount: '500', currency: 'JPY' })
    const { categories } = await getDashboardSummary(user, now, offline)
    expect(categories).toEqual(['A', 'B', 'C'].map((label) => ({ label, amount: '100000', percent: 33 })))
  })
})
