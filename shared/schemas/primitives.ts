import { z } from 'zod'

export const currencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, 'Use a three-letter uppercase currency code')

export const decimalAmountSchema = z
  .string()
  .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/, 'Use a plain decimal string')

export const positiveDecimalAmountSchema = decimalAmountSchema.refine(
  (value) => !value.startsWith('-') && /[1-9]/.test(value),
  'Amount must be greater than zero',
)

export const nonnegativeDecimalAmountSchema = decimalAmountSchema.refine(
  (value) => !value.startsWith('-') || !/[1-9]/.test(value),
  'Amount cannot be negative',
)

export const localDateTimeSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/, 'Use YYYY-MM-DDTHH:mm:ss local time')
  .refine((value) => {
    const parsed = new Date(`${value}Z`)
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 19) === value
  }, 'Enter a valid local datetime')

export const timeZoneSchema = z.string().min(1).refine((timeZone) => {
  if (/^[+-]\d/.test(timeZone)) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}, 'Use a valid IANA timezone')

export const moneyValueSchema = z.object({
  amount: positiveDecimalAmountSchema,
  currency: currencyCodeSchema,
})

export const nonnegativeMoneyValueSchema = z.object({
  amount: nonnegativeDecimalAmountSchema,
  currency: currencyCodeSchema,
})

// shortcut: technical upper bounds only; exact product field limits are OQ-06, tighten when it closes.
/** Optional free text: trimmed, '' and missing both become null. */
export const optionalText = (max: number) =>
  z.string().trim().max(max, `Tối đa ${max} ký tự.`).transform((value) => value || null).nullable().optional()

/** Optional field where a cleared form input ('') means null. */
export const emptyToNull = <T extends z.ZodType>(schema: T) =>
  z.union([schema, z.literal('').transform(() => null)]).nullable().optional()
