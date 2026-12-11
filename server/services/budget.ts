import { and, eq, isNull, sql } from 'drizzle-orm'
import type { BudgetPreviewInput } from '#shared/schemas/account'
import type { BudgetPreviewDto, BudgetSummaryDto, FxRateDto } from '#shared/types/domain'
import { db } from '../database'
import { expenses, users } from '../database/schema'
import { addFractions, minorUnitsToDecimalString, monthlyFraction, roundHalfUp, type Fraction } from '../utils/money'
import { getLocalDateAt } from '../utils/timezone'
import { convertWithStored, getRates, toFxRateDto, type Fetcher, type StoredRate } from './exchange-rates'
import { fail, unauthenticatedMessage } from '../utils/errors'
import { toMinor } from './records'
import { listActiveSubscriptions } from './subscriptions'

export interface Contribution {
  kind: 'subscription' | 'expense'
  id: string | null
  currency: string
  /** Monthly amount in `currency` minor units, exact. */
  monthly: Fraction
}

const zero: Fraction = { num: 0n, den: 1n }

async function account(userId: string) {
  const [row] = await db.select().from(users).where(eq(users.id, userId))
  return row ?? fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
}

export function currentMonth(now: Date, timeZone: string): string {
  return getLocalDateAt(now, timeZone).slice(0, 7)
}

/** ACTIVE subscriptions at full monthly equivalent (no proration) plus this month's expenses (OQ-01, OQ-02). */
async function loadContributions(userId: string, month: string): Promise<Contribution[]> {
  const subs = (await listActiveSubscriptions(userId))
    .map((row): Contribution => ({
      kind: 'subscription',
      id: row.id,
      currency: row.currency,
      monthly: monthlyFraction(row.amountMinor, row.billingCycle),
    }))
  // spentAt is record-local wall-clock text, so its month is its first seven characters.
  const spent = (await db.select().from(expenses)
    .where(and(eq(expenses.userId, userId), isNull(expenses.deletedAt), sql`left(${expenses.spentAt}, 7) = ${month}`)))
    .map((row): Contribution => ({ kind: 'expense', id: row.id, currency: row.currency, monthly: { num: row.amountMinor, den: 1n } }))
  return [...subs, ...spent]
}

function rateDtos(rates: Map<string, StoredRate>, to: string, used: Set<string>): FxRateDto[] {
  return [...used].filter((from) => from !== to && rates.has(from)).sort().map((from) => toFxRateDto(from, to, rates.get(from)!))
}

function summarize(contributions: Contribution[], currency: string, capMinor: bigint | null, month: string, rates: Map<string, StoredRate>): BudgetSummaryDto {
  let recurring = zero
  let spent = zero
  const missing = new Set<string>()
  for (const item of contributions) {
    const converted = convertWithStored(item.monthly, item.currency, currency, rates)
    if (!converted) {
      missing.add(item.currency)
      continue
    }
    if (item.kind === 'subscription') recurring = addFractions(recurring, converted)
    else spent = addFractions(spent, converted)
  }
  // OQ-04: round once on each displayed value; the total is rounded from the exact sum.
  const totalMinor = roundHalfUp(addFractions(recurring, spent))
  const money = (minor: bigint) => minorUnitsToDecimalString(minor, currency)
  const status = capMinor === null ? 'NO_CAP' : totalMinor < capMinor ? 'UNDER' : totalMinor === capMinor ? 'AT' : 'OVER'
  return {
    month,
    currency,
    recurringTotal: money(roundHalfUp(recurring)),
    expenseTotal: money(roundHalfUp(spent)),
    total: money(totalMinor),
    cap: capMinor === null ? null : money(capMinor),
    remaining: capMinor === null ? null : money(capMinor > totalMinor ? capMinor - totalMinor : 0n),
    overage: capMinor === null ? null : money(totalMinor > capMinor ? totalMinor - capMinor : 0n),
    status,
    missingRates: [...missing].sort(),
    rates: rateDtos(rates, currency, new Set(contributions.map((item) => item.currency))),
  }
}

export async function getBudgetSummary(userId: string, now = new Date(), fetcher?: Fetcher): Promise<BudgetSummaryDto> {
  const user = await account(userId)
  const month = currentMonth(now, user.timezone)
  const contributions = await loadContributions(userId, month)
  const rates = await getRates(user.defaultCurrency, contributions.map((item) => item.currency), now, fetcher)
  return summarize(contributions, user.defaultCurrency, user.monthlyCapMinor, month, rates)
}

/** Warning-before-save: projected budget if the given record is created or edited (baseline subtracted). */
export async function previewBudget(userId: string, input: BudgetPreviewInput, now = new Date(), fetcher?: Fetcher): Promise<BudgetPreviewDto> {
  const user = await account(userId)
  const month = currentMonth(now, user.timezone)
  const current = await loadContributions(userId, month)
  const amountMinor = toMinor(input.amount, input.currency)
  const counts = input.kind === 'subscription'
    ? (input.status ?? 'ACTIVE') === 'ACTIVE'
    : !!input.spentAt && input.spentAt.slice(0, 7) === month
  const added: Contribution | null = counts
    ? {
        kind: input.kind,
        id: input.id ?? null,
        currency: input.currency,
        monthly: monthlyFraction(amountMinor, input.kind === 'subscription' ? input.billingCycle ?? 'MONTHLY' : 'MONTHLY'),
      }
    : null
  const projected = [
    ...current.filter((item) => !(input.id && item.kind === input.kind && item.id === input.id)),
    ...(added ? [added] : []),
  ]
  const rates = await getRates(user.defaultCurrency, projected.concat(current).map((item) => item.currency), now, fetcher)
  const after = summarize(projected, user.defaultCurrency, user.monthlyCapMinor, month, rates)
  return {
    before: summarize(current, user.defaultCurrency, user.monthlyCapMinor, month, rates),
    after,
    reachesCap: !!added && (after.status === 'AT' || after.status === 'OVER'),
  }
}
