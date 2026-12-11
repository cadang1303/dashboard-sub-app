import { and, eq, isNull } from 'drizzle-orm'
import type { UpcomingDto, UpcomingItemDto } from '#shared/types/domain'
import { db } from '../database'
import { users, warranties } from '../database/schema'
import { getSubscriptionDueState, getWarrantyState } from '../utils/date'
import { minorUnitsToDecimalString, roundHalfUp } from '../utils/money'
import { zonedLocalToInstant } from '../utils/timezone'
import { convertWithStored, getRates, toFxRateDto, type Fetcher, type StoredRate } from './exchange-rates'
import { listActiveSubscriptions } from './subscriptions'
import { fail, unauthenticatedMessage } from '../utils/errors'

interface Ranked {
  item: UpcomingItemDto
  /** Converted price in account-currency minor units for tie-breaking; unknown prices sort last. */
  price: bigint
}

const priceDesc = (a: Ranked, b: Ranked) => (a.price === b.price ? 0 : a.price > b.price ? -1 : 1)
const instantOf = (ranked: Ranked) => Date.parse(ranked.item.instant)

/** Instant ascending, then price descending (decided rules 17/19). */
export function compareUpcoming(a: Ranked, b: Ranked): number {
  return instantOf(a) - instantOf(b) || priceDesc(a, b)
}

function convert(amountMinor: bigint | null, currency: string | null, accountCurrency: string, rates: Map<string, StoredRate>) {
  if (amountMinor === null || !currency) return { converted: null, price: -1n }
  if (currency === accountCurrency) return { converted: null, price: amountMinor }
  const exact = convertWithStored({ num: amountMinor, den: 1n }, currency, accountCurrency, rates)
  if (!exact) return { converted: null, price: -1n }
  const minor = roundHalfUp(exact)
  const { rate, observedAt } = toFxRateDto(currency, accountCurrency, rates.get(currency)!)
  return { price: minor, converted: { amount: minorUnitsToDecimalString(minor, accountCurrency), currency: accountCurrency, rate, observedAt } }
}

export interface UpcomingResult {
  sections: Record<keyof UpcomingDto, Ranked[]>
  accountCurrency: string
}

/** Builds the Upcoming sections from owner-scoped, non-deleted records; only ACTIVE subscriptions are due. */
export async function collectUpcoming(userId: string, now = new Date(), fetcher?: Fetcher): Promise<UpcomingResult> {
  const [row] = await db.select().from(users).where(eq(users.id, userId))
  const user = row ?? fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
  const subs = await listActiveSubscriptions(userId)
  const wars = await db.select().from(warranties)
    .where(and(eq(warranties.userId, userId), isNull(warranties.deletedAt)))
  const rates = await getRates(user.defaultCurrency, [...subs.map((s) => s.currency), ...wars.flatMap((w) => w.currency ?? [])], now, fetcher)

  const sections: UpcomingResult['sections'] = { overdue: [], dueToday: [], upcoming: [], warrantiesExpiring: [], warrantiesExpired: [] }
  for (const sub of subs) {
    const timezone = sub.timezone ?? user.timezone
    const state = getSubscriptionDueState(sub.nextBillingDate, sub.reminderDays, now, timezone)
    if (!state) continue
    const { converted, price } = convert(sub.amountMinor, sub.currency, user.defaultCurrency, rates)
    const item: UpcomingItemDto = {
      type: 'subscription', id: sub.id, name: sub.name, at: sub.nextBillingDate, timezone,
      instant: zonedLocalToInstant(sub.nextBillingDate, timezone).toISOString(), state,
      amount: minorUnitsToDecimalString(sub.amountMinor, sub.currency), currency: sub.currency, billingCycle: sub.billingCycle, converted,
    }
    sections[state === 'OVERDUE' ? 'overdue' : state === 'DUE_TODAY' ? 'dueToday' : 'upcoming'].push({ item, price })
  }
  for (const war of wars) {
    const timezone = war.timezone ?? user.timezone
    const state = getWarrantyState(war.warrantyEndsAt, now, timezone)
    if (state === 'UNDER_WARRANTY') continue
    const { converted, price } = convert(war.purchasePriceMinor, war.currency, user.defaultCurrency, rates)
    const item: UpcomingItemDto = {
      type: 'warranty', id: war.id, name: war.name, at: war.warrantyEndsAt, timezone,
      instant: zonedLocalToInstant(war.warrantyEndsAt, timezone).toISOString(), state,
      amount: war.purchasePriceMinor === null || !war.currency ? null : minorUnitsToDecimalString(war.purchasePriceMinor, war.currency),
      currency: war.currency, billingCycle: null, converted,
    }
    sections[state === 'EXPIRED' ? 'warrantiesExpired' : 'warrantiesExpiring'].push({ item, price })
  }
  for (const list of Object.values(sections)) list.sort(compareUpcoming)
  // Most recently expired first is more useful than oldest first; price still breaks ties descending.
  sections.warrantiesExpired.sort((a, b) => instantOf(b) - instantOf(a) || priceDesc(a, b))
  return { sections, accountCurrency: user.defaultCurrency }
}

export async function getUpcoming(userId: string, now = new Date(), fetcher?: Fetcher): Promise<UpcomingDto> {
  const { sections } = await collectUpcoming(userId, now, fetcher)
  const items = (key: keyof UpcomingDto) => sections[key].map((ranked) => ranked.item)
  return {
    overdue: items('overdue'),
    dueToday: items('dueToday'),
    upcoming: items('upcoming'),
    warrantiesExpiring: items('warrantiesExpiring'),
    warrantiesExpired: items('warrantiesExpired'),
  }
}
