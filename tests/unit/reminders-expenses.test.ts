import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { expenseCreateSchema } from '#shared/schemas/expenses'
import { subscriptionCreateSchema } from '#shared/schemas/subscriptions'

const db = await useTestDb('myr-rem-')
const { createUser } = await import('../../server/services/auth')
const subs = await import('../../server/services/subscriptions')
const exp = await import('../../server/services/expenses')
const { reminderInstant, listReminders } = await import('../../server/services/reminders')
const { getBudgetSummary } = await import('../../server/services/budget')

const HCM = 'Asia/Ho_Chi_Minh'
// 2025-03-20 17:00 in Ho Chi Minh.
const now = new Date('2025-03-20T10:00:00Z')
const iso = (d: Date) => d.toISOString()

describe('reminderInstant (OQ-08)', () => {
  it('subtracts reminderDays from the record-local due date and reminds at 00:00 account time', () => {
    expect(iso(reminderInstant('2025-03-25T15:00:00', HCM, 3, HCM))).toBe('2025-03-21T17:00:00.000Z')
    expect(iso(reminderInstant('2025-03-25T15:00:00', HCM, 90, HCM))).toBe('2024-12-24T17:00:00.000Z')
  })

  it('reminderDays=0 reminds at 00:00 on the due day, or the previous day when due at 00:00', () => {
    expect(iso(reminderInstant('2025-03-25T09:00:00', HCM, 0, HCM))).toBe('2025-03-24T17:00:00.000Z')
    expect(iso(reminderInstant('2025-03-25T00:00:00', HCM, 0, HCM))).toBe('2025-03-23T17:00:00.000Z')
  })

  it('uses the record timezone for the due date and stays before the due instant across zones', () => {
    // Due 2025-03-25 01:00 Tokyo = 03-24 16:00Z; 00:00 New York on 03-25 would be after it.
    const at = reminderInstant('2025-03-25T01:00:00', 'Asia/Tokyo', 0, 'America/New_York')
    expect(iso(at)).toBe('2025-03-24T04:00:00.000Z')
    expect(at < new Date('2025-03-24T16:00:00Z')).toBe(true)
  })
})

describe('listReminders', () => {
  const user = createUser('rem@example.test', 'x')!.id
  const other = createUser('rem-other@example.test', 'x')!.id
  const add = (userId: string, o: Record<string, unknown>) => subs.createSubscription(userId, subscriptionCreateSchema.parse({
    name: 'S', amount: '100000', currency: 'VND', billingCycle: 'MONTHLY', nextBillingDate: '2025-03-25T00:00:00', reminderDays: 7, ...o,
  }), now)
  add(other, { name: 'Not mine', nextBillingDate: '2025-03-21T00:00:00' })
  add(user, { name: 'Due in 5, remind 7', nextBillingDate: '2025-03-25T09:00:00' })
  add(user, { name: 'Overdue', nextBillingDate: '2025-03-19T09:00:00' })
  add(user, { name: 'Remind tomorrow', nextBillingDate: '2025-03-28T09:00:00', reminderDays: 7 })
  add(user, { name: 'Paused', nextBillingDate: '2025-03-21T09:00:00', status: 'PAUSED' })
  const deleted = add(user, { name: 'Deleted', nextBillingDate: '2025-03-21T09:00:00' })
  subs.deleteSubscription(user, deleted.id, now)

  it('returns owner-scoped ACTIVE reminders whose time has passed, sorted by due instant', () => {
    const result = listReminders(user, now)
    expect(result.map((r) => [r.name, r.overdue])).toEqual([['Overdue', true], ['Due in 5, remind 7', false]])
  })

  it('is computed on read, so repeated reads never duplicate a reminder', () => {
    expect(listReminders(user, now)).toEqual(listReminders(user, now))
  })
})

describe('expenses', () => {
  const user = createUser('exp@example.test', 'x')!.id
  const other = createUser('exp-other@example.test', 'x')!.id
  const input = (o: Record<string, unknown> = {}) => expenseCreateSchema.parse({
    name: 'Sửa xe', amount: '250000', currency: 'VND', spentAt: '2025-03-10T08:00:00', ...o,
  })

  it('creates, edits, soft-deletes and restores with audited history', () => {
    const created = exp.createExpense(user, input(), now)
    expect(created).toMatchObject({ amount: '250000', currency: 'VND', deletedAt: null })
    expect(exp.updateExpense(user, created.id, { amount: '300000' }, now).amount).toBe('300000')
    const deleted = exp.deleteExpense(user, created.id, now)
    expect(deleted.restorableUntil).not.toBeNull()
    expect(() => exp.updateExpense(user, created.id, { name: 'x' }, now)).toThrow(/khôi phục/)
    expect(exp.restoreExpense(user, created.id, now).deletedAt).toBeNull()
    expect(exp.getExpenseHistory(user, created.id).map((e) => e.action)).toEqual(['RESTORE', 'DELETE', 'UPDATE', 'CREATE'])
  })

  it('rejects a future spentAt and hides other owners’ records', () => {
    expect(() => exp.createExpense(user, input({ spentAt: '2025-03-21T00:00:00' }), now)).toThrow(/Dữ liệu không hợp lệ/)
    const mine = exp.createExpense(user, input({ name: 'Mine' }), now)
    expect(() => exp.getExpense(other, mine.id, now)).toThrow(/Không tìm thấy/)
    expect(exp.listExpenses(other, { page: 1, limit: 20, deleted: false }, now).data).toEqual([])
  })

  it('counts in the month of spentAt only', async () => {
    const u = createUser('exp-month@example.test', 'x')!.id
    exp.createExpense(u, input({ amount: '100000' }), now)
    exp.createExpense(u, input({ amount: '999000', spentAt: '2025-02-28T23:00:00' }), now)
    const removed = exp.createExpense(u, input({ amount: '5000' }), now)
    exp.deleteExpense(u, removed.id, now)
    const offline = async (): Promise<unknown> => { throw new Error('offline') }
    expect((await getBudgetSummary(u, now, offline)).expenseTotal).toBe('100000')
    expect(exp.listExpenses(u, { page: 1, limit: 20, deleted: false, month: '2025-02' }, now).data.map((e) => e.amount)).toEqual(['999000'])
  })
})
