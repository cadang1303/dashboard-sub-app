import { desc, eq } from 'drizzle-orm'
import type { DashboardSummaryDto } from '#shared/types/domain'
import { db } from '../database'
import { auditEvents, users } from '../database/schema'
import { addFractions, minorUnitsToDecimalString, monthlyFraction, roundHalfUp, type Fraction } from '../utils/money'
import { getBudgetSummary } from './budget'
import { convertWithStored, getRates, type Fetcher } from './exchange-rates'
import { listActiveSubscriptions } from './subscriptions'
import { compareUpcoming, collectUpcoming } from './upcoming'

const previewSize = 3
const activitySize = 6

/** Converted monthly cost of ACTIVE subscriptions grouped by free-text category. */
async function categoryBreakdown(rows: Awaited<ReturnType<typeof listActiveSubscriptions>>, currency: string, now: Date, fetcher?: Fetcher) {
  const rates = await getRates(currency, rows.map((row) => row.currency), now, fetcher)
  const totals = new Map<string, Fraction>()
  for (const row of rows) {
    const monthly = convertWithStored(monthlyFraction(row.amountMinor, row.billingCycle), row.currency, currency, rates)
    if (!monthly) continue // reported through budget.missingRates
    const label = row.category?.trim() || 'Chưa phân nhóm'
    totals.set(label, addFractions(totals.get(label) ?? { num: 0n, den: 1n }, monthly))
  }
  const rounded = [...totals].map(([label, amount]) => ({ label, minor: roundHalfUp(amount) }))
  const sum = rounded.reduce((total, item) => total + item.minor, 0n)
  return rounded
    .sort((a, b) => (a.minor === b.minor ? a.label.localeCompare(b.label) : a.minor > b.minor ? -1 : 1))
    .map(({ label, minor }) => ({
      label,
      amount: minorUnitsToDecimalString(minor, currency),
      percent: sum ? Number((minor * 100n + sum / 2n) / sum) : 0,
    }))
}

async function recentActivity(userId: string): Promise<DashboardSummaryDto['activity']> {
  const events = await db.select().from(auditEvents)
    .where(eq(auditEvents.userId, userId))
    .orderBy(desc(auditEvents.occurredAt), desc(auditEvents.seq))
    .limit(activitySize)
  return events.map((event) => {
      const snapshot = JSON.parse(event.afterJson ?? event.beforeJson ?? '{}') as { name?: string }
      return {
        id: event.id,
        action: event.action as DashboardSummaryDto['activity'][number]['action'],
        entityType: event.entityType as DashboardSummaryDto['activity'][number]['entityType'],
        entityId: event.entityId,
        name: snapshot.name ?? '—',
        occurredAt: event.occurredAt.toISOString(),
      }
    })
}

export async function getDashboardSummary(userId: string, now = new Date(), fetcher?: Fetcher): Promise<DashboardSummaryDto> {
  const [user] = await db.select({ currency: users.defaultCurrency }).from(users).where(eq(users.id, userId))
  // shortcut: budget and upcoming still load their own rows (2 more queries); pass `subs` in if this shows up in profiling.
  const subs = await listActiveSubscriptions(userId)
  const [budget, { sections }, categories, activity] = await Promise.all([
    getBudgetSummary(userId, now, fetcher),
    collectUpcoming(userId, now, fetcher),
    categoryBreakdown(subs, user!.currency, now, fetcher),
    recentActivity(userId),
  ])
  // Expired warranties are history, not upcoming work, so they stay out of the preview.
  const previewPool = [...sections.overdue, ...sections.dueToday, ...sections.upcoming, ...sections.warrantiesExpiring].sort(compareUpcoming)

  return {
    budget,
    activeSubscriptions: subs.length,
    warrantiesExpiringSoon: sections.warrantiesExpiring.length,
    dueToday: sections.dueToday.map((ranked) => ranked.item),
    preview: previewPool.slice(0, previewSize).map((ranked) => ranked.item),
    previewTotal: previewPool.length,
    categories,
    activity,
  }
}
