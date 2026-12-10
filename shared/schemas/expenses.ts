import { z } from 'zod'
import { currencyCodeSchema, emptyToNull, localDateTimeSchema, optionalText, positiveDecimalAmountSchema, timeZoneSchema } from './primitives'

// OQ-01: minimal one-time expense; spentAt not in the future is checked in the service with the record timezone.
const expenseFields = z.object({
  name: z.string().trim().min(1, 'Nhập tên khoản chi.').max(100, 'Tối đa 100 ký tự.'),
  amount: positiveDecimalAmountSchema,
  currency: currencyCodeSchema,
  spentAt: localDateTimeSchema,
  timezone: emptyToNull(timeZoneSchema),
  notes: optionalText(1000),
})

export const expenseCreateSchema = expenseFields
export const expensePatchSchema = expenseFields.partial()

export const expenseListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  deleted: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Tháng có dạng YYYY-MM.').optional(),
})

export type ExpenseCreateInput = z.output<typeof expenseCreateSchema>
export type ExpensePatchInput = z.output<typeof expensePatchSchema>
export type ExpenseListQuery = z.output<typeof expenseListQuerySchema>
