export const subscriptionStatusLabels: Record<string, string> = {
  ACTIVE: 'Đang hoạt động',
  PAUSED: 'Đã tạm dừng',
  CANCELLED: 'Đã hủy',
}

export const billingCycleLabels: Record<string, string> = {
  MONTHLY: 'Hàng tháng',
  YEARLY: 'Hàng năm',
}

/** Formats an API decimal string without passing it through a float. */
export function formatMoney(amount: string, currency: string): string {
  // Intl keeps the exact value of a decimal string; the cast covers TS lib signatures without string support.
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency }).format(amount as unknown as number)
}

/** `YYYY-MM-DDTHH:mm:ss` wall-clock text → "31 thg 3, 2025 · 09:00", shown as stored (record timezone). */
export function formatLocalDateTime(value: string): string {
  const [date = '', time = '00:00'] = value.split('T')
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  const calendarDate = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day)))
  return `${calendarDate} · ${time.slice(0, 5)}`
}

/** UTC instant (ISO string) shown in the account timezone. */
export function formatInstant(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(iso))
}

export const warrantyStateLabels: Record<string, string> = {
  UNDER_WARRANTY: 'Còn bảo hành',
  EXPIRING_SOON: 'Sắp hết bảo hành',
  EXPIRES_TODAY: 'Hết bảo hành hôm nay',
  EXPIRED: 'Đã hết bảo hành',
}

export const dueStateLabels: Record<string, string> = {
  OVERDUE: 'Quá hạn',
  DUE_TODAY: 'Đến hạn hôm nay',
  UPCOMING: 'Sắp đến hạn',
  ...warrantyStateLabels,
}
