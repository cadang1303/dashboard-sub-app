import { z } from 'zod'
import {
  currencyCodeSchema,
  emptyToNull,
  localDateTimeSchema,
  nonnegativeDecimalAmountSchema,
  optionalText,
  timeZoneSchema,
} from './primitives'

// Cross-field rules (end ≥ purchase, price needs currency, purchase not future) run in the service on merged values.
const warrantyFields = z.object({
  name: z.string().trim().min(1, 'Nhập tên tài sản.').max(100, 'Tối đa 100 ký tự.'),
  category: z.string().trim().min(1, 'Nhập nhóm.').max(100, 'Tối đa 100 ký tự.'),
  brand: optionalText(100),
  model: optionalText(100),
  seller: optionalText(100),
  serialNumber: optionalText(100),
  purchaseDate: localDateTimeSchema,
  warrantyEndsAt: localDateTimeSchema,
  timezone: emptyToNull(timeZoneSchema),
  purchasePrice: emptyToNull(nonnegativeDecimalAmountSchema),
  currency: emptyToNull(currencyCodeSchema),
  notes: optionalText(1000),
})

export const warrantyCreateSchema = warrantyFields
export const warrantyPatchSchema = warrantyFields.partial()

export const warrantyListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  deleted: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  currency: currencyCodeSchema.optional(),
  priceMin: nonnegativeDecimalAmountSchema.optional(),
  priceMax: nonnegativeDecimalAmountSchema.optional(),
  endFrom: localDateTimeSchema.optional(),
  endTo: localDateTimeSchema.optional(),
  purchaseFrom: localDateTimeSchema.optional(),
  purchaseTo: localDateTimeSchema.optional(),
  sortBy: z.enum(['warrantyEndsAt', 'name', 'createdAt']).default('warrantyEndsAt'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
}).refine(
  (query) => !(query.priceMin || query.priceMax) || query.currency,
  { message: 'Chọn tiền tệ khi lọc theo khoảng giá.', path: ['currency'] },
)

export type WarrantyCreateInput = z.output<typeof warrantyCreateSchema>
export type WarrantyPatchInput = z.output<typeof warrantyPatchSchema>
export type WarrantyListQuery = z.output<typeof warrantyListQuerySchema>
