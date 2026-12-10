import { describe, expect, it } from 'vitest'
import { getLocalDateAt } from '../../server/utils/timezone'

describe('getLocalDateAt', () => {
  const instant = new Date('2025-03-10T17:30:00Z')

  it('returns the calendar date in the given IANA zone', () => {
    expect(getLocalDateAt(instant, 'Asia/Ho_Chi_Minh')).toBe('2025-03-11')
    expect(getLocalDateAt(instant, 'UTC')).toBe('2025-03-10')
    // 01:30 EST, the morning US DST starts.
    expect(getLocalDateAt(new Date('2025-03-09T06:30:00Z'), 'America/New_York')).toBe('2025-03-09')
  })

  it('rejects offsets, unknown zones and invalid instants', () => {
    expect(() => getLocalDateAt(instant, '+07:00')).toThrow(RangeError)
    expect(() => getLocalDateAt(instant, 'Mars/Base')).toThrow(RangeError)
    expect(() => getLocalDateAt(new Date(Number.NaN), 'UTC')).toThrow(RangeError)
  })
})

describe('zonedLocalToInstant', () => {
  it('converts wall-clock time in a zone to the UTC instant', async () => {
    const { zonedLocalToInstant } = await import('../../server/utils/timezone')
    expect(zonedLocalToInstant('2025-03-11T00:30:00', 'Asia/Ho_Chi_Minh').toISOString()).toBe('2025-03-10T17:30:00.000Z')
    expect(zonedLocalToInstant('2025-07-01T12:00:00', 'America/New_York').toISOString()).toBe('2025-07-01T16:00:00.000Z')
    expect(zonedLocalToInstant('2025-01-01T12:00:00', 'America/New_York').toISOString()).toBe('2025-01-01T17:00:00.000Z')
  })
})
