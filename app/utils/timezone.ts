export interface TimezoneOption {
  value: string
  label: string
}

const commonTimezones = [
  'Pacific/Midway',
  'Pacific/Honolulu',
  'America/Anchorage',
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'America/Toronto',
  'America/Sao_Paulo',
  'Atlantic/Azores',
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Athens',
  'Africa/Cairo',
  'Europe/Moscow',
  'Asia/Dubai',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Dhaka',
  'Asia/Bangkok',
  'Asia/Ho_Chi_Minh',
  'Asia/Jakarta',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Taipei',
  'Asia/Seoul',
  'Asia/Tokyo',
  'Australia/Brisbane',
  'Australia/Sydney',
  'Pacific/Auckland',
]

function formatGmtOffset(timeZone: string, date: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(date)
    const offset = parts.find(part => part.type === 'timeZoneName')?.value ?? 'GMT'
    return offset === 'GMT' ? 'GMT+0' : offset
  } catch {
    return 'GMT'
  }
}

export function buildTimezoneOptions(current?: string): TimezoneOption[] {
  const now = new Date()
  const list = current && !commonTimezones.includes(current)
    ? [current, ...commonTimezones]
    : commonTimezones

  return list.map(tz => ({
    value: tz,
    label: `(${formatGmtOffset(tz, now)}) ${tz}`,
  }))
}

