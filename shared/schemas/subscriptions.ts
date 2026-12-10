import { maxReminderDays } from '../constants'
import { z } from 'zod'
import {
  currencyCodeSchema,
  emptyToNull,
  localDateTimeSchema,
  nonnegativeDecimalAmountSchema,
  optionalText,
  positiveDecimalAmountSchema,
  timeZoneSchema,
} from './primitives'

export const subscriptionStatusSchema = z.enum(['ACTIVE', 'PAUSED', 'CANCELLED'])
export const billingCycleSchema = z.enum(['MONTHLY', 'YEARLY'])

// No .default() here: PATCH uses .partial() and must not reset omitted fields.
const subscriptionFields = z.object({
  name: z.string().trim().min(1, 'Nhập tên gói định kỳ.').max(100, 'Tối đa 100 ký tự.'),
  provider: optionalText(100),
  category: optionalText(100),
  amount: positiveDecimalAmountSchema,
  currency: currencyCodeSchema,
  billingCycle: billingCycleSchema,
  nextBillingDate: localDateTimeSchema,
  startedAt: localDateTimeSchema.nullable().optional(),
  timezone: emptyToNull(timeZoneSchema),
  status: subscriptionStatusSchema,
  reminderDays: z.number().int().min(0, 'Tối thiểu 0 ngày.').max(maxReminderDays, `Tối đa ${maxReminderDays} ngày.`),
  notes: optionalText(1000),
})

export const subscriptionCreateSchema = subscriptionFields.extend({
  status: subscriptionStatusSchema.default('ACTIVE'),
  reminderDays: subscriptionFields.shape.reminderDays.default(7),
})

export const subscriptionPatchSchema = subscriptionFields.partial()

export const subscriptionRenewSchema = z.object({
  renewedAt: localDateTimeSchema.optional(),
}).default({})

export const subscriptionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: subscriptionStatusSchema.optional(),
  deleted: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  currency: currencyCodeSchema.optional(),
  amountMin: nonnegativeDecimalAmountSchema.optional(),
  amountMax: nonnegativeDecimalAmountSchema.optional(),
  dueFrom: localDateTimeSchema.optional(),
  dueTo: localDateTimeSchema.optional(),
  startFrom: localDateTimeSchema.optional(),
  startTo: localDateTimeSchema.optional(),
  sortBy: z.enum(['nextBillingDate', 'name', 'createdAt']).default('nextBillingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
}).refine(
  (query) => !(query.amountMin || query.amountMax) || query.currency,
  { message: 'Chọn tiền tệ khi lọc theo khoảng giá.', path: ['currency'] },
)

export type SubscriptionCreateInput = z.output<typeof subscriptionCreateSchema>
export type SubscriptionPatchInput = z.output<typeof subscriptionPatchSchema>
export type SubscriptionListQuery = z.output<typeof subscriptionListQuerySchema>
