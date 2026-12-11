import { eq } from 'drizzle-orm'
import type { AccountPatchInput } from '#shared/schemas/account'
import type { AccountDto } from '#shared/types/domain'
import { db } from '../database'
import { users } from '../database/schema'
import { getCurrencyFractionDigits, minorUnitsToDecimalString, roundHalfUp } from '../utils/money'
import { convertWithStored, getRates, type Fetcher } from './exchange-rates'
import { fail, invalidField, unauthenticatedMessage } from '../utils/errors'
import { toMinor } from './records'

type UserRow = typeof users.$inferSelect

function toAccountDto(row: UserRow): AccountDto {
  return {
    id: row.id,
    email: row.email,
    timezone: row.timezone,
    defaultCurrency: row.defaultCurrency,
    monthlyCap: row.monthlyCapMinor === null ? null : minorUnitsToDecimalString(row.monthlyCapMinor, row.defaultCurrency),
  }
}

async function findUser(userId: string): Promise<UserRow> {
  const [row] = await db.select().from(users).where(eq(users.id, userId))
  return row ?? fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
}

export async function getAccount(userId: string): Promise<AccountDto> {
  return toAccountDto(await findUser(userId))
}

/**
 * Updates timezone, default currency and cap. Changing the currency without sending a new cap converts
 * the stored cap with the latest saved rate, rounded half-up to the new currency (OQ-03).
 */
export async function updateAccount(userId: string, patch: AccountPatchInput, now = new Date(), fetcher?: Fetcher): Promise<AccountDto> {
  const user = await findUser(userId)
  const currency = patch.defaultCurrency ?? user.defaultCurrency
  try {
    getCurrencyFractionDigits(currency)
  } catch {
    invalidField('defaultCurrency', 'Tiền tệ không được hỗ trợ.')
  }

  let monthlyCapMinor = user.monthlyCapMinor
  if (patch.monthlyCap !== undefined) {
    monthlyCapMinor = patch.monthlyCap === null ? null : toMinor(patch.monthlyCap, currency, 'monthlyCap')
  } else if (monthlyCapMinor !== null && currency !== user.defaultCurrency) {
    const rates = await getRates(currency, [user.defaultCurrency], now, fetcher)
    const converted = convertWithStored({ num: monthlyCapMinor, den: 1n }, user.defaultCurrency, currency, rates)
    if (!converted) fail(409, 'NO_RATE', 'Chưa có tỷ giá để quy đổi hạn mức sang tiền tệ mới. Hãy thử lại sau hoặc nhập hạn mức mới.')
    // A tiny cap can round to 0; keep at least one minor unit so the cap stays valid (> 0).
    monthlyCapMinor = roundHalfUp(converted) || 1n
  }

  const [row] = await db.update(users)
    .set({ timezone: patch.timezone ?? user.timezone, defaultCurrency: currency, monthlyCapMinor, updatedAt: now })
    .where(eq(users.id, userId))
    .returning()
  return toAccountDto(row!)
}
