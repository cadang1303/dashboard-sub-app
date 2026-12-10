import { z } from 'zod'
import { billingCycleSchema, subscriptionStatusSchema } from './subscriptions'
import { currencyCodeSchema, emptyToNull, localDateTimeSchema, positiveDecimalAmountSchema, timeZoneSchema } from './primitives'

export const accountPatchSchema = z.object({
  timezone: timeZoneSchema.optional(),
  defaultCurrency: currencyCodeSchema.optional(),
  monthlyCap: emptyToNull(positiveDecimalAmountSchema),
})

export const budgetPreviewSchema = z.object({
  kind: z.enum(['subscription', 'expense']),
  /** Existing record being edited; its current contribution is replaced, not added twice. */
  id: z.string().min(1).optional(),
  amount: positiveDecimalAmountSchema,
  currency: currencyCodeSchema,
  billingCycle: billingCycleSchema.optional(),
  status: subscriptionStatusSchema.optional(),
  spentAt: localDateTimeSchema.optional(),
})

export type AccountPatchInput = z.output<typeof accountPatchSchema>
export type BudgetPreviewInput = z.output<typeof budgetPreviewSchema>
