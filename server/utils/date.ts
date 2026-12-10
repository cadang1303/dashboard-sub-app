import { maxReminderDays, restoreWindowDays } from '#shared/constants'
import type { BillingCycle, SubscriptionDueState, WarrantyState } from '#shared/types/domain'
import { getLocalDateAt } from './timezone'

/** A warranty ending within this many local days is EXPIRING_SOON. */
export const warrantySoonDays = 30

export interface LocalDateTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const localDateTimePattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/
const millisecondsPerDay = 24 * 60 * 60 * 1000
const restoreWindowMs = restoreWindowDays * millisecondsPerDay

function makeUtcDate(year: number, month: number, day: number): Date {
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return date
}

export function parseLocalDateTime(value: string): LocalDateTimeParts {
  const match = localDateTimePattern.exec(value)
  if (!match) {
    throw new RangeError('Expected local datetime in YYYY-MM-DDTHH:mm:ss format')
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] = match
  const parts = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
    hour: Number(hourText),
    minute: Number(minuteText),
    second: Number(secondText),
  }
  const date = makeUtcDate(parts.year, parts.month, parts.day)

  if (
    date.getUTCFullYear() !== parts.year
    || date.getUTCMonth() + 1 !== parts.month
    || date.getUTCDate() !== parts.day
    || parts.hour > 23
    || parts.minute > 59
    || parts.second > 59
  ) {
    throw new RangeError('Invalid local datetime')
  }

  return parts
}

function formatLocalDateTime(parts: LocalDateTimeParts): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${String(parts.year).padStart(4, '0')}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`
}

function daysInMonth(year: number, month: number): number {
  const firstOfNextMonth = makeUtcDate(year, month + 1, 1)
  firstOfNextMonth.setUTCDate(0)
  return firstOfNextMonth.getUTCDate()
}

/** `anchorDay` keeps the billing day after a short month clamps it (31 → Feb 28 → Mar 31, not Mar 28). */
export function addBillingInterval(
  localDateTime: string,
  cycle: BillingCycle,
  anchorDay = parseLocalDateTime(localDateTime).day,
): string {
  const parts = parseLocalDateTime(localDateTime)
  const monthIndex = parts.month - 1 + (cycle === 'MONTHLY' ? 1 : 0)
  const year = parts.year + (cycle === 'YEARLY' ? 1 : Math.floor(monthIndex / 12))
  const month = (monthIndex % 12) + 1

  return formatLocalDateTime({
    ...parts,
    year,
    month,
    day: Math.min(anchorDay, daysInMonth(year, month)),
  })
}

export function calculateRenewalDate(
  currentDueDate: string,
  renewedAt: string,
  cycle: BillingCycle,
  startedAt?: string | null,
): string {
  const due = parseLocalDateTime(currentDueDate)
  parseLocalDateTime(renewedAt)
  // Overdue renewal restarts the cycle from renewedAt.
  if (currentDueDate <= renewedAt) return addBillingInterval(renewedAt, cycle)
  // Early renewal keeps the cycle; a month-end due date earlier than the start day was clamped, so restore the start day.
  const startDay = startedAt ? parseLocalDateTime(startedAt).day : 0
  const clamped = startDay > due.day && due.day === daysInMonth(due.year, due.month)
  return addBillingInterval(currentDueDate, cycle, clamped ? startDay : due.day)
}

function localDayNumber(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) {
    throw new RangeError('Expected local date in YYYY-MM-DD format')
  }
  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const utcDate = makeUtcDate(year, month, day)
  if (
    utcDate.getUTCFullYear() !== year
    || utcDate.getUTCMonth() + 1 !== month
    || utcDate.getUTCDate() !== day
  ) {
    throw new RangeError('Invalid local date')
  }
  return Math.floor(utcDate.getTime() / millisecondsPerDay)
}

function datePortion(localDateTime: string): string {
  parseLocalDateTime(localDateTime)
  return localDateTime.slice(0, 10)
}

export function getSubscriptionDueState(
  dueAt: string,
  reminderDays: number,
  now: Date,
  timeZone: string,
): SubscriptionDueState | null {
  if (!Number.isInteger(reminderDays) || reminderDays < 0 || reminderDays > maxReminderDays) {
    throw new RangeError(`reminderDays must be an integer from 0 through ${maxReminderDays}`)
  }

  const dueDate = datePortion(dueAt)
  const today = getLocalDateAt(now, timeZone)
  if (dueDate < today) return 'OVERDUE'
  if (dueDate === today) return 'DUE_TODAY'
  return localDayNumber(dueDate) - localDayNumber(today) <= reminderDays
    ? 'UPCOMING'
    : null
}

export function getWarrantyState(
  warrantyEndsAt: string,
  now: Date,
  timeZone: string,
): WarrantyState {
  const endDate = datePortion(warrantyEndsAt)
  const today = getLocalDateAt(now, timeZone)
  if (endDate < today) return 'EXPIRED'
  if (endDate === today) return 'EXPIRES_TODAY'
  if (localDayNumber(endDate) - localDayNumber(today) <= warrantySoonDays) {
    return 'EXPIRING_SOON'
  }
  return 'UNDER_WARRANTY'
}

export function isRestoreEligible(
  deletedAt: Date | number,
  now: Date | number = new Date(),
): boolean {
  const deletedAtMs = deletedAt instanceof Date ? deletedAt.getTime() : deletedAt
  const nowMs = now instanceof Date ? now.getTime() : now

  return Number.isFinite(deletedAtMs)
    && Number.isFinite(nowMs)
    && nowMs >= deletedAtMs
    && nowMs <= deletedAtMs + restoreWindowMs
}

/** Restore deadline (ISO) shown to the user, or null once the window has passed; same window as isRestoreEligible. */
export function restorableUntil(deletedAt: Date | null, now: Date = new Date()): string | null {
  return deletedAt && isRestoreEligible(deletedAt, now) ? new Date(deletedAt.getTime() + restoreWindowMs).toISOString() : null
}
