import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { subscriptionCreateSchema, subscriptionListQuerySchema } from '#shared/schemas/subscriptions'
import { warrantyCreateSchema, warrantyListQuerySchema } from '#shared/schemas/warranties'
import { expenseCreateSchema, expenseListQuerySchema } from '#shared/schemas/expenses'
import type { MailMessage } from '../../server/services/mail'

await useTestDb()
const { createUser } = await import('../../server/services/auth')
const sec = await import('../../server/services/account-security')
const subs = await import('../../server/services/subscriptions')
const wars = await import('../../server/services/warranties')
const exps = await import('../../server/services/expenses')
const { escapeLike } = await import('../../server/services/records')

const now = new Date('2025-03-20T10:00:00Z')
const inbox = () => {
  const sent: MailMessage[] = []
  return { sent, mailer: async (m: MailMessage) => { sent.push(m) } }
}
const tokenFrom = (m: MailMessage) => new URL(m.text.match(/https?:\/\/\S+/)![0]).searchParams.get('token')!
const outcomes = (results: PromiseSettledResult<unknown>[]) => results.map((r) => r.status).sort()

// PGlite runs one query/transaction at a time, so these check the outcome, not the row locks;
// scripts/smoke-api.sh races restores on real Postgres.
describe('concurrent requests', () => {
  it('lets only one of two verifyEmail calls spend a token', async () => {
    const user = (await createUser('race-verify@example.test', 'h'))!
    const { sent, mailer } = inbox()
    await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)
    const token = tokenFrom(sent[0]!)
    expect(outcomes(await Promise.allSettled([sec.verifyEmail(token, now), sec.verifyEmail(token, now)]))).toEqual(['fulfilled', 'rejected'])
  })

  it('lets only one of two resetPassword calls spend a token', async () => {
    await createUser('race-reset@example.test', 'h')
    const { sent, mailer } = inbox()
    await sec.requestPasswordReset('race-reset@example.test', 'https://app.test', now, mailer)
    const token = tokenFrom(sent[0]!)
    expect(outcomes(await Promise.allSettled([sec.resetPassword(token, 'a', now), sec.resetPassword(token, 'b', now)]))).toEqual(['fulfilled', 'rejected'])
  })

  const kinds = {
    subscription: {
      create: (userId: string) => subs.createSubscription(userId, subscriptionCreateSchema.parse({
        name: 'S', amount: '1000', currency: 'VND', billingCycle: 'MONTHLY', nextBillingDate: '2025-04-01T00:00:00',
      }), now),
      remove: subs.deleteSubscription, restore: subs.restoreSubscription, history: subs.getSubscriptionHistory,
    },
    warranty: {
      create: (userId: string) => wars.createWarranty(userId, warrantyCreateSchema.parse({
        name: 'W', category: 'c', purchaseDate: '2025-01-01T00:00:00', warrantyEndsAt: '2026-01-01T00:00:00',
      }), now),
      remove: wars.deleteWarranty, restore: wars.restoreWarranty, history: wars.getWarrantyHistory,
    },
    expense: {
      create: (userId: string) => exps.createExpense(userId, expenseCreateSchema.parse({
        name: 'E', amount: '1000', currency: 'VND', spentAt: '2025-03-01T00:00:00',
      }), now),
      remove: exps.deleteExpense, restore: exps.restoreExpense, history: exps.getExpenseHistory,
    },
  }

  it.each(Object.keys(kinds) as (keyof typeof kinds)[])('restores a deleted %s once and audits it once', async (kind) => {
    const k = kinds[kind]
    const userId = (await createUser(`race-restore-${kind}@example.test`, 'h'))!.id
    const { id } = await k.create(userId)
    await k.remove(userId, id, now)
    const results = await Promise.allSettled([k.restore(userId, id, now), k.restore(userId, id, now)])
    expect(outcomes(results)).toEqual(['fulfilled', 'rejected'])
    expect(results.find((r) => r.status === 'rejected')).toMatchObject({ reason: { statusCode: 409 } })
    expect((await k.history(userId, id)).map((e) => e.action)).toEqual(['RESTORE', 'DELETE', 'CREATE'])
  })
})

describe('escapeLike', () => {
  it('escapes LIKE wildcards and the escape character itself', () => {
    expect(escapeLike('50%')).toBe('50\\%')
    expect(escapeLike('a_b')).toBe('a\\_b')
    expect(escapeLike('C:\\x')).toBe('C:\\\\x')
  })
})

describe('search', () => {
  it('folds Vietnamese capitals and treats LIKE wildcards literally', async () => {
    const userId = (await createUser('search@example.test', 'h'))!.id
    for (const name of ['điện thoại', 'Gói 50%', 'Gói 500', 'Gói_1', 'Gói21', 'C:\\x']) {
      await subs.createSubscription(userId, subscriptionCreateSchema.parse({
        name, amount: '1000', currency: 'VND', billingCycle: 'MONTHLY', nextBillingDate: '2025-04-01T00:00:00',
      }), now)
    }
    const search = async (q: string) =>
      (await subs.listSubscriptions(userId, subscriptionListQuerySchema.parse({ search: q }), now)).data.map((s) => s.name)
    expect(await search('ĐIỆN')).toEqual(['điện thoại'])
    expect(await search('50%')).toEqual(['Gói 50%'])
    expect(await search('_1')).toEqual(['Gói_1'])
    expect(await search('C:\\')).toEqual(['C:\\x'])
  })

  it('treats wildcards literally in warranty and expense search', async () => {
    const userId = (await createUser('search-other@example.test', 'h'))!.id
    for (const name of ['Gói_1', 'Gói21']) {
      await wars.createWarranty(userId, warrantyCreateSchema.parse({ name, category: 'c', purchaseDate: '2025-01-01T00:00:00', warrantyEndsAt: '2026-01-01T00:00:00' }), now)
      await exps.createExpense(userId, expenseCreateSchema.parse({ name, amount: '1000', currency: 'VND', spentAt: '2025-03-01T00:00:00' }), now)
    }
    const names = (page: { data: { name: string }[] }) => page.data.map((r) => r.name)
    expect(names(await wars.listWarranties(userId, warrantyListQuerySchema.parse({ search: '_1' }), now))).toEqual(['Gói_1'])
    expect(names(await exps.listExpenses(userId, expenseListQuerySchema.parse({ search: '_1' }), now))).toEqual(['Gói_1'])
  })
})
