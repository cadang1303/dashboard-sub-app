import { describe, expect, it } from 'vitest'
import {
  addBillingInterval,
  calculateRenewalDate,
  getSubscriptionDueState,
  getWarrantyState,
  isRestoreEligible,
  parseLocalDateTime,
  restorableUntil,
} from '../../server/utils/date'

const HCM = 'Asia/Ho_Chi_Minh'
// 2025-03-11 00:30 in Ho Chi Minh (UTC+7), still 2025-03-10 in UTC.
const now = new Date('2025-03-10T17:30:00Z')

describe('parseLocalDateTime', () => {
  it('rejects malformed and impossible datetimes', () => {
    expect(() => parseLocalDateTime('2025-01-01 00:00:00')).toThrow(RangeError)
    expect(() => parseLocalDateTime('2025-02-30T00:00:00')).toThrow(RangeError)
    expect(() => parseLocalDateTime('2025-01-01T24:00:00')).toThrow(RangeError)
  })
})

describe('addBillingInterval', () => {
  it('clamps month-end days to the target month', () => {
    expect(addBillingInterval('2025-01-31T09:00:00', 'MONTHLY')).toBe('2025-02-28T09:00:00')
    expect(addBillingInterval('2024-01-31T09:00:00', 'MONTHLY')).toBe('2024-02-29T09:00:00')
  })

  it('rolls December into January of the next year', () => {
    expect(addBillingInterval('2025-12-15T00:00:00', 'MONTHLY')).toBe('2026-01-15T00:00:00')
  })

  it('maps leap day to Feb 28 for yearly cycles', () => {
    expect(addBillingInterval('2024-02-29T08:00:00', 'YEARLY')).toBe('2025-02-28T08:00:00')
  })
})

describe('calculateRenewalDate', () => {
  it('advances from the due date when renewed early', () => {
    expect(calculateRenewalDate('2025-03-10T08:00:00', '2025-03-01T00:00:00', 'MONTHLY'))
      .toBe('2025-04-10T08:00:00')
  })

  it('restores the start day only when the due date was a month-end clamp', () => {
    expect(calculateRenewalDate('2025-02-28T08:00:00', '2025-02-01T00:00:00', 'MONTHLY', '2025-01-31T08:00:00'))
      .toBe('2025-03-31T08:00:00')
    // due day moved by the user (10th, not month end): keep it
    expect(calculateRenewalDate('2025-03-10T08:00:00', '2025-03-01T00:00:00', 'MONTHLY', '2025-01-31T08:00:00'))
      .toBe('2025-04-10T08:00:00')
  })

  it('restores a leap-day start on yearly renewals only when the year has Feb 29', () => {
    expect(calculateRenewalDate('2027-02-28T08:00:00', '2027-02-01T00:00:00', 'YEARLY', '2024-02-29T08:00:00'))
      .toBe('2028-02-29T08:00:00')
    expect(calculateRenewalDate('2025-02-28T08:00:00', '2025-02-01T00:00:00', 'YEARLY', '2024-02-29T08:00:00'))
      .toBe('2026-02-28T08:00:00')
  })

  it('advances from the renewal time when renewed late', () => {
    expect(calculateRenewalDate('2025-03-10T08:00:00', '2025-03-20T12:00:00', 'MONTHLY'))
      .toBe('2025-04-20T12:00:00')
  })
})

describe('getSubscriptionDueState', () => {
  it('uses the account timezone for today', () => {
    expect(getSubscriptionDueState('2025-03-11T09:00:00', 3, now, HCM)).toBe('DUE_TODAY')
    expect(getSubscriptionDueState('2025-03-11T09:00:00', 3, now, 'UTC')).toBe('UPCOMING')
    expect(getSubscriptionDueState('2025-03-10T23:00:00', 3, now, HCM)).toBe('OVERDUE')
  })

  it('includes the reminder boundary day and excludes the day after', () => {
    expect(getSubscriptionDueState('2025-03-14T00:00:00', 3, now, HCM)).toBe('UPCOMING')
    expect(getSubscriptionDueState('2025-03-15T00:00:00', 3, now, HCM)).toBeNull()
  })

  it('rejects reminder days outside 0..90', () => {
    expect(() => getSubscriptionDueState('2025-03-14T00:00:00', 91, now, HCM)).toThrow(RangeError)
    expect(() => getSubscriptionDueState('2025-03-14T00:00:00', -1, now, HCM)).toThrow(RangeError)
  })
})

describe('getWarrantyState', () => {
  it('derives states around today and the 30-day window', () => {
    expect(getWarrantyState('2025-03-10T23:59:59', now, HCM)).toBe('EXPIRED')
    expect(getWarrantyState('2025-03-11T00:00:00', now, HCM)).toBe('EXPIRES_TODAY')
    expect(getWarrantyState('2025-04-10T00:00:00', now, HCM)).toBe('EXPIRING_SOON')
    expect(getWarrantyState('2025-04-11T00:00:00', now, HCM)).toBe('UNDER_WARRANTY')
  })
})

describe('isRestoreEligible', () => {
  const deletedAt = Date.UTC(2025, 0, 1)
  const sevenDays = 7 * 24 * 60 * 60 * 1000

  it('allows restore through exactly seven days', () => {
    expect(isRestoreEligible(deletedAt, deletedAt)).toBe(true)
    expect(isRestoreEligible(deletedAt, deletedAt + sevenDays)).toBe(true)
  })

  it('rejects after the window or before deletion', () => {
    expect(isRestoreEligible(deletedAt, deletedAt + sevenDays + 1)).toBe(false)
    expect(isRestoreEligible(deletedAt, deletedAt - 1)).toBe(false)
    expect(isRestoreEligible(Number.NaN, deletedAt)).toBe(false)
  })
})

describe('restorableUntil', () => {
  const deletedAt = new Date(Date.UTC(2025, 0, 1))
  const deadline = new Date(deletedAt.getTime() + 7 * 24 * 60 * 60 * 1000)

  it('returns the deadline inside the window and null outside it', () => {
    expect(restorableUntil(null, deletedAt)).toBeNull()
    expect(restorableUntil(deletedAt, deadline)).toBe(deadline.toISOString())
    expect(restorableUntil(deletedAt, new Date(deadline.getTime() + 1))).toBeNull()
  })
})
