function assertValidTimeZone(timeZone: string): void {
  if (/^[+-]\d/.test(timeZone)) {
    throw new RangeError(`Timezone must be an IANA identifier: ${timeZone}`)
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
  } catch {
    throw new RangeError(`Invalid IANA timezone: ${timeZone}`)
  }
}

/** Wall-clock `YYYY-MM-DDTHH:mm:ss` for an instant in an IANA timezone. */
export function getLocalDateTimeAt(instant: Date, timeZone: string): string {
  if (Number.isNaN(instant.getTime())) {
    throw new RangeError('Invalid instant')
  }
  assertValidTimeZone(timeZone)

  const parts = new Intl.DateTimeFormat('en-US', {
    calendar: 'iso8601',
    numberingSystem: 'latn',
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant)
  const part = (type: string) => parts.find((item) => item.type === type)?.value
  const [year, month, day, hour, minute, second] = ['year', 'month', 'day', 'hour', 'minute', 'second'].map(part)
  if (!year || !month || !day || !hour || !minute || !second) {
    throw new RangeError('Could not format local date in timezone')
  }

  return `${year.padStart(4, '0')}-${month}-${day}T${hour}:${minute}:${second}`
}

export function getLocalDateAt(instant: Date, timeZone: string): string {
  return getLocalDateTimeAt(instant, timeZone).slice(0, 10)
}

/**
 * UTC instant for a local wall-clock `YYYY-MM-DDTHH:mm:ss` in an IANA timezone.
 * Two offset passes settle DST transitions; a time inside a spring-forward gap maps just past the gap.
 */
export function zonedLocalToInstant(localDateTime: string, timeZone: string): Date {
  const asUtc = Date.parse(`${localDateTime}Z`)
  if (Number.isNaN(asUtc)) throw new RangeError('Invalid local datetime')
  const offsetAt = (instant: number) => Date.parse(`${getLocalDateTimeAt(new Date(instant), timeZone)}Z`) - instant
  let instant = asUtc - offsetAt(asUtc)
  instant = asUtc - offsetAt(instant)
  return new Date(instant)
}
