import type { ReminderDto } from '#shared/types/domain'
import { minorUnitsToDecimalString } from '../utils/money'
import { zonedLocalToInstant } from '../utils/timezone'
import { accountTimezone } from './records'
import { listActiveSubscriptions } from './subscriptions'

const shiftDate = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * OQ-08: take the due date in the record timezone, subtract reminderDays, remind at 00:00 account time.
 * The reminder must precede the due instant (reminderDays=0 with a 00:00 due, or cross-timezone), so step back a day until it does.
 */
export function reminderInstant(nextBillingDate: string, recordTimezone: string, reminderDays: number, accountTz: string): Date {
  const due = zonedLocalToInstant(nextBillingDate, recordTimezone)
  let date = shiftDate(nextBillingDate.slice(0, 10), -reminderDays)
  let at = zonedLocalToInstant(`${date}T00:00:00`, accountTz)
  while (at >= due) {
    date = shiftDate(date, -1)
    at = zonedLocalToInstant(`${date}T00:00:00`, accountTz)
  }
  return at
}

/**
 * In-app reminders computed on read: every ACTIVE subscription whose reminder time has passed, until it is renewed.
 * No delivery is recorded, so nothing can be reported as sent or sent twice; email/push are deferred.
 */
export async function listReminders(userId: string, now = new Date()): Promise<ReminderDto[]> {
  const accountTz = await accountTimezone(userId)
  return (await listActiveSubscriptions(userId))
    .flatMap((row) => {
      const timezone = row.timezone ?? accountTz
      const remindAt = reminderInstant(row.nextBillingDate, timezone, row.reminderDays, accountTz)
      if (remindAt > now) return []
      const dueAt = zonedLocalToInstant(row.nextBillingDate, timezone)
      return [{
        subscriptionId: row.id,
        name: row.name,
        amount: minorUnitsToDecimalString(row.amountMinor, row.currency),
        currency: row.currency,
        nextBillingDate: row.nextBillingDate,
        timezone,
        remindAt: remindAt.toISOString(),
        dueAt: dueAt.toISOString(),
        overdue: dueAt <= now,
      }]
    })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
}
