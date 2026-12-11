import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { maxReminderDays } from '#shared/constants'
import { useTestDb } from '../helpers/test-db'

const db = await useTestDb()
const run = (query: ReturnType<typeof sql>) => db.execute(query)
// Drizzle wraps driver errors as "Failed query"; the Postgres message naming the constraint is the cause.
const violates = (constraint: string | RegExp) => ({ cause: expect.objectContaining({ message: expect.stringMatching(constraint) }) })

await run(sql`INSERT INTO users (id, email, password_hash, created_at, updated_at) VALUES ('u1', 'person@example.test', 'h', now(), now())`)
await run(sql`INSERT INTO subscriptions (id, user_id, name, amount_minor, currency, billing_cycle, next_billing_date, reminder_days, created_at, updated_at)
  VALUES ('s1', 'u1', 'x', 100, 'VND', 'MONTHLY', '2026-01-01T09:00:00', 7, now(), now())`)

describe('postgres baseline migration', () => {
  it('creates every table', async () => {
    const { rows } = await run(sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`)
    expect(rows.map((r) => r.table_name)).toEqual(['audit_events', 'auth_tokens', 'expenses', 'fx_rates', 'subscriptions', 'users', 'warranties'])
  })

  it('rejects a second account whose email differs only in case', async () => {
    await expect(run(sql`INSERT INTO users (id, email, password_hash, created_at, updated_at) VALUES ('u2', 'PERSON@example.test', 'h', now(), now())`)).rejects.toMatchObject(violates('users_email_unique'))
  })

  it('caps reminder_days at the same value the app validates against', async () => {
    await run(sql.raw(`UPDATE subscriptions SET reminder_days = ${maxReminderDays}`))
    await expect(run(sql.raw(`UPDATE subscriptions SET reminder_days = ${maxReminderDays + 1}`))).rejects.toMatchObject(violates('subscriptions_reminder_days_range'))
  })

  it.each([
    ['amount_minor = 0', 'subscriptions_amount_positive'],
    ["currency = 'VN'", 'subscriptions_currency_length'],
    ["billing_cycle = 'ANNUAL'", 'subscriptions_billing_cycle'],
    ["status = 'DELETED'", 'subscriptions_status'],
    ["next_billing_date = '2026-01-01'", 'subscriptions_next_billing_date_format'],
    ["started_at = '2026-01-01 09:00:00'", 'subscriptions_started_at_format'],
  ])('rejects subscriptions SET %s', async (assignment, constraint) => {
    await expect(run(sql.raw(`UPDATE subscriptions SET ${assignment}`))).rejects.toMatchObject(violates(constraint))
  })

  it('rejects invalid warranties, expenses and account caps', async () => {
    const warranty = (cols: string, vals: string) => run(sql.raw(`INSERT INTO warranties (id, user_id, name, category, created_at, updated_at, ${cols}) VALUES (gen_random_uuid()::text, 'u1', 'w', 'c', now(), now(), ${vals})`))
    await expect(warranty('purchase_date, warranty_ends_at', "'2026-02-01T00:00:00', '2026-01-01T00:00:00'")).rejects.toMatchObject(violates('warranties_date_order'))
    await expect(warranty('purchase_date, warranty_ends_at, purchase_price_minor', "'2026-01-01T00:00:00', '2027-01-01T00:00:00', 100")).rejects.toMatchObject(violates('warranties_price_currency_required'))
    await expect(warranty('purchase_date, warranty_ends_at', "'2026-01-01', '2027-01-01T00:00:00'")).rejects.toMatchObject(violates('warranties_purchase_date_format'))
    await expect(run(sql`INSERT INTO expenses (id, user_id, name, amount_minor, currency, spent_at, created_at, updated_at) VALUES ('e1', 'u1', 'x', 100, 'VND', '2026-01-01', now(), now())`)).rejects.toMatchObject(violates('expenses_spent_at_format'))
    await expect(run(sql`UPDATE users SET monthly_cap_minor = 0`)).rejects.toMatchObject(violates('users_monthly_cap_positive'))
  })

  it.each([
    ['warranties', "INSERT INTO warranties (id, user_id, name, category, purchase_date, warranty_ends_at, purchase_price_minor, currency, created_at, updated_at) VALUES ('w1', 'u1', 'w', 'c', '2026-01-01T00:00:00', '2027-01-01T00:00:00', -1, 'VND', now(), now())", 'warranties_purchase_price_nonnegative'],
    ['warranties', "INSERT INTO warranties (id, user_id, name, category, purchase_date, warranty_ends_at, currency, created_at, updated_at) VALUES ('w2', 'u1', 'w', 'c', '2026-01-01T00:00:00', '2027-01-01T00:00:00', 'US', now(), now())", 'warranties_currency_length'],
    ['warranties', "INSERT INTO warranties (id, user_id, name, category, purchase_date, warranty_ends_at, created_at, updated_at) VALUES ('w3', 'u1', 'w', 'c', '2026-01-01T00:00:00', '2027-01-01', now(), now())", 'warranties_ends_at_format'],
    ['expenses', "INSERT INTO expenses (id, user_id, name, amount_minor, currency, spent_at, created_at, updated_at) VALUES ('e2', 'u1', 'x', 0, 'VND', '2026-01-01T00:00:00', now(), now())", 'expenses_amount_positive'],
    ['expenses', "INSERT INTO expenses (id, user_id, name, amount_minor, currency, spent_at, created_at, updated_at) VALUES ('e3', 'u1', 'x', 1, 'VN', '2026-01-01T00:00:00', now(), now())", 'expenses_currency_length'],
    ['auth_tokens', "INSERT INTO auth_tokens (id, user_id, type, token_hash, expires_at, created_at) VALUES ('t1', 'u1', 'LOGIN', 'h', now(), now())", 'auth_tokens_type'],
    ['fx_rates', "INSERT INTO fx_rates (id, base_currency, quote_currency, rate, observed_at) VALUES ('f1', 'US', 'VND', '1', now())", 'fx_rates_base_currency_length'],
    ['fx_rates', "INSERT INTO fx_rates (id, base_currency, quote_currency, rate, observed_at) VALUES ('f2', 'USD', 'VN', '1', now())", 'fx_rates_quote_currency_length'],
    ['subscriptions', "INSERT INTO subscriptions (id, user_id, name, amount_minor, currency, billing_cycle, next_billing_date, reminder_days, created_at, updated_at) VALUES ('s2', 'missing', 'x', 1, 'VND', 'MONTHLY', '2026-01-01T09:00:00', 7, now(), now())", 'subscriptions_user_id_users_id_fk'],
  ])('rejects an invalid %s row (%#)', async (_, insert, constraint) => {
    await expect(run(sql.raw(insert))).rejects.toMatchObject(violates(constraint))
  })
})
