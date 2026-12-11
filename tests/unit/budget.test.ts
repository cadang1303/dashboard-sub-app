import { beforeEach, describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { subscriptionCreateSchema } from '#shared/schemas/subscriptions'
import { addFractions, convertFraction, parseRate, roundHalfUp } from '../../server/utils/money'

const db = await useTestDb()
const schema = await import('../../server/database/schema')
const { createUser } = await import('../../server/services/auth')
const subs = await import('../../server/services/subscriptions')
const fx = await import('../../server/services/exchange-rates')
const budget = await import('../../server/services/budget')
const account = await import('../../server/services/account')

// 2025-03-20 17:00 in Ho Chi Minh → budget month 2025-03.
const now = new Date('2025-03-20T10:00:00Z')
const failing = async (): Promise<unknown> => {
  throw new Error('offline')
}
// VND base: 1 VND = 0.00004 USD (→ 25,000 VND per USD) and 0.00003 EUR.
const vndRates = async () => ({ date: '2025-03-20', vnd: { usd: 0.00004, eur: 0.00003, vnd: 1, bad: 'x' } })

beforeEach(() => fx.resetProviderBackoff())

function addSub(userId: string, overrides: Record<string, unknown>) {
  return subs.createSubscription(userId, subscriptionCreateSchema.parse({
    name: 'S', amount: '100000', currency: 'VND', billingCycle: 'MONTHLY', nextBillingDate: '2025-04-01T00:00:00', ...overrides,
  }), now)
}

async function addExpense(userId: string, amountMinor: bigint, currency: string, spentAt: string) {
  const [row] = await db.insert(schema.expenses).values({ userId, name: 'E', amountMinor, currency, spentAt }).returning()
  return row!
}

function setCap(userId: string, monthlyCap: string | null) {
  return account.updateAccount(userId, { monthlyCap }, now, failing)
}

describe('fractions and rates', () => {
  it('parses decimal and exponent rates exactly', () => {
    expect(parseRate('25432.1')).toEqual({ num: 254321n, den: 10n })
    expect(parseRate('3.93e-5')).toEqual({ num: 393n, den: 10_000_000n })
    expect(parseRate('1E+3')).toEqual({ num: 1000n, den: 1n })
    expect(() => parseRate('0')).toThrow(RangeError)
    expect(() => parseRate('-1')).toThrow(RangeError)
  })

  it('rounds half-up once on the exact value', () => {
    expect(roundHalfUp({ num: 5n, den: 2n })).toBe(3n)
    expect(roundHalfUp({ num: 7n, den: 3n })).toBe(2n)
    // Three yearly 1 VND items: each 1/12, sum 3/12 → 0 when rounded once (not 0+0+0 from per-item rounding by accident).
    expect(roundHalfUp(addFractions(addFractions({ num: 1n, den: 12n }, { num: 1n, den: 12n }), { num: 1n, den: 12n }))).toBe(0n)
  })

  it('converts between minor units of different precision', () => {
    // 5.99 USD × 25,000 VND/USD = 149,750 VND
    expect(roundHalfUp(convertFraction({ num: 599n, den: 1n }, 'USD', 'VND', { num: 25000n, den: 1n }))).toBe(149750n)
  })

  it('extracts only valid numeric rates from the provider body', () => {
    expect([...fx.parseProviderResponse('VND', { vnd: { usd: 0.00004, bad: 'x', toolong: 1 } })]).toEqual([['USD', '0.00004']])
    expect(fx.parseProviderResponse('VND', { usd: {} }).size).toBe(0)
  })
})

describe('exchange rates', () => {
  it('stores fetched rates, then falls back to the last good rate when the provider fails', async () => {
    const first = await fx.getRates('VND', ['USD'], now, vndRates)
    expect(first.get('USD')?.rate).toBe('0.00004')
    fx.resetProviderBackoff()
    const later = new Date(now.getTime() + 24 * 60 * 60 * 1000)
    const fallback = await fx.getRates('VND', ['USD'], later, failing)
    expect(fallback.get('USD')).toMatchObject({ rate: '0.00004', observedAt: now })
  })

  it('keeps the stored rate when a refresh jumps more than 50%, but accepts a normal move', async () => {
    const day = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000)
    // GBP base so the VND rates other tests rely on stay untouched.
    const feed = (usd: number) => async () => ({ gbp: { usd } })
    await fx.getRates('GBP', ['USD'], now, feed(1.25))
    fx.resetProviderBackoff()
    expect((await fx.getRates('GBP', ['USD'], day(2), feed(12.5))).get('USD')).toMatchObject({ rate: '1.25', observedAt: now })
    fx.resetProviderBackoff()
    expect((await fx.getRates('GBP', ['USD'], day(3), feed(1.3))).get('USD')).toMatchObject({ rate: '1.3', observedAt: day(3) })
    // Downward too; the bound is relative change (|new/old - 1| > 0.5), i.e. accepts ×0.5…×1.5.
    fx.resetProviderBackoff()
    expect((await fx.getRates('GBP', ['USD'], day(4), feed(0.6))).get('USD')).toMatchObject({ rate: '1.3', observedAt: day(3) })
  })

  it('returns no rate for a currency that never had one', async () => {
    expect((await fx.getRates('JPY', ['VND'], now, failing)).size).toBe(0)
  })
})

describe('budget summary', () => {
  it('sums ACTIVE subscriptions (yearly ÷ 12) and this month’s expenses in the default currency', async () => {
    const user = (await createUser('sum@example.test', 'x'))!.id
    await fx.getRates('VND', ['USD'], now, vndRates)
    await addSub(user, { amount: '100000' })
    await addSub(user, { amount: '1200000', billingCycle: 'YEARLY' })
    await addSub(user, { amount: '5.99', currency: 'USD' })
    await addSub(user, { amount: '999999', status: 'PAUSED' })
    await addExpense(user, 50000n, 'VND', '2025-03-01T00:00:00')
    await addExpense(user, 70000n, 'VND', '2025-02-28T23:59:59')
    const summary = await budget.getBudgetSummary(user, now, failing)
    expect(summary).toMatchObject({
      month: '2025-03',
      currency: 'VND',
      recurringTotal: '349750',
      expenseTotal: '50000',
      total: '399750',
      status: 'NO_CAP',
      missingRates: [],
    })
    expect(summary.rates).toEqual([{ from: 'USD', to: 'VND', rate: '25000', observedAt: summary.rates[0]!.observedAt }])
  })

  it('excludes currencies without any rate and reports them', async () => {
    const user = (await createUser('missing@example.test', 'x'))!.id
    await addSub(user, { amount: '1000', currency: 'GBP' })
    await addSub(user, { amount: '1000' })
    const summary = await budget.getBudgetSummary(user, now, failing)
    expect(summary).toMatchObject({ total: '1000', missingRates: ['GBP'] })
  })

  it('reports AT on equality and OVER with the overage', async () => {
    const user = (await createUser('cap@example.test', 'x'))!.id
    await addSub(user, { amount: '100000' })
    await setCap(user, '100000')
    expect(await budget.getBudgetSummary(user, now, failing)).toMatchObject({ status: 'AT', remaining: '0', overage: '0' })
    await setCap(user, '90000')
    expect(await budget.getBudgetSummary(user, now, failing)).toMatchObject({ status: 'OVER', overage: '10000' })
  })
})

describe('budget preview', () => {
  it('warns before a new item reaches the cap and replaces the baseline when editing', async () => {
    const user = (await createUser('preview@example.test', 'x'))!.id
    const sub = await addSub(user, { amount: '60000' })
    await setCap(user, '100000')

    const adding = await budget.previewBudget(user, { kind: 'subscription', amount: '40000', currency: 'VND' }, now, failing)
    expect(adding).toMatchObject({ reachesCap: true, before: { total: '60000' }, after: { total: '100000', status: 'AT' } })

    const editing = await budget.previewBudget(user, { kind: 'subscription', id: sub.id, amount: '90000', currency: 'VND' }, now, failing)
    expect(editing).toMatchObject({ reachesCap: false, after: { total: '90000', status: 'UNDER' } })

    const paused = await budget.previewBudget(user, { kind: 'subscription', amount: '999999', currency: 'VND', status: 'PAUSED' }, now, failing)
    expect(paused.reachesCap).toBe(false)

    const lastMonth = await budget.previewBudget(user, { kind: 'expense', amount: '999999', currency: 'VND', spentAt: '2025-02-28T00:00:00' }, now, failing)
    expect(lastMonth).toMatchObject({ reachesCap: false, after: { total: '60000' } })
  })
})

describe('account settings', () => {
  it('converts the cap with the latest stored rate when the default currency changes', async () => {
    const user = (await createUser('currency@example.test', 'x'))!.id
    await setCap(user, '250000')
    // USD base: 1 USD = 25,000 VND.
    await fx.getRates('USD', ['VND'], now, async () => ({ usd: { vnd: 25000 } }))
    expect(await account.updateAccount(user, { defaultCurrency: 'USD' }, now, failing)).toMatchObject({ defaultCurrency: 'USD', monthlyCap: '10.00' })
  })

  it('refuses to change currency when the cap cannot be converted, and keeps an explicit new cap', async () => {
    const user = (await createUser('norate@example.test', 'x'))!.id
    await setCap(user, '250000')
    await expect(account.updateAccount(user, { defaultCurrency: 'CHF' }, now, failing)).rejects.toMatchObject({ statusCode: 409 })
    expect(await account.updateAccount(user, { defaultCurrency: 'CHF', monthlyCap: '300' }, now, failing)).toMatchObject({ monthlyCap: '300.00' })
  })

  it('validates timezone-independent fields', async () => {
    const user = (await createUser('invalid@example.test', 'x'))!.id
    await expect(account.updateAccount(user, { defaultCurrency: 'XYZ' }, now, failing)).rejects.toMatchObject({ statusCode: 400 })
    await expect(account.updateAccount(user, { monthlyCap: '1.234' }, now, failing)).rejects.toMatchObject({ statusCode: 400 })
  })
})
