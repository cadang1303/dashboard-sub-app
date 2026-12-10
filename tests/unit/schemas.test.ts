import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema, resetPasswordSchema } from '#shared/schemas/auth'
import { emptyToNull, localDateTimeSchema, nonnegativeDecimalAmountSchema, optionalText, positiveDecimalAmountSchema } from '#shared/schemas/primitives'
import { warrantyCreateSchema, warrantyListQuerySchema } from '#shared/schemas/warranties'

const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown) => schema.safeParse(value).success

describe('auth schemas', () => {
  it('normalizes the email and enforces the password policy only on register/reset', () => {
    expect(registerSchema.parse({ email: '  A@Example.TEST ', password: 'Abcdefg1' }).email).toBe('a@example.test')
    for (const password of ['Abc1', 'abcdefg1', 'ABCDEFG1', 'Abcdefgh', `A1${'a'.repeat(255)}`]) {
      expect(ok(registerSchema, { email: 'a@example.test', password })).toBe(false)
    }
    expect(ok(loginSchema, { email: 'a@example.test', password: 'weak' })).toBe(true)
    expect(ok(resetPasswordSchema, { token: 'short', password: 'Abcdefg1' })).toBe(false)
  })
})

describe('primitives', () => {
  it('accepts only plain decimals with the right sign', () => {
    expect(ok(positiveDecimalAmountSchema, '0.01')).toBe(true)
    for (const bad of ['0', '0.00', '-1', '1e3', '01', '1.', ' 1']) expect(ok(positiveDecimalAmountSchema, bad)).toBe(false)
    expect(ok(nonnegativeDecimalAmountSchema, '0')).toBe(true)
    expect(ok(nonnegativeDecimalAmountSchema, '-0.5')).toBe(false)
  })

  it('rejects impossible local datetimes', () => {
    expect(ok(localDateTimeSchema, '2024-02-29T00:00:00')).toBe(true)
    expect(ok(localDateTimeSchema, '2025-02-29T00:00:00')).toBe(false)
    expect(ok(localDateTimeSchema, '2025-03-01T24:00:00')).toBe(false)
  })

  it('maps blank optional input to null', () => {
    expect(optionalText(5).parse('  ')).toBeNull()
    expect(optionalText(5).parse(' ab ')).toBe('ab')
    expect(ok(optionalText(5), 'abcdef')).toBe(false)
    expect(emptyToNull(positiveDecimalAmountSchema).parse('')).toBeNull()
    expect(emptyToNull(positiveDecimalAmountSchema).parse(undefined)).toBeUndefined()
    expect(ok(emptyToNull(positiveDecimalAmountSchema), '-1')).toBe(false)
  })
})

describe('record schemas', () => {
  it('clears warranty price fields with blank input and caps list page size', () => {
    const parsed = warrantyCreateSchema.parse({
      name: 'TV', category: 'Điện tử', purchaseDate: '2024-01-01T00:00:00', warrantyEndsAt: '2026-01-01T00:00:00',
      purchasePrice: '', currency: '', timezone: '',
    })
    expect(parsed).toMatchObject({ purchasePrice: null, currency: null, timezone: null })
    expect(ok(warrantyListQuerySchema, { limit: '100' })).toBe(true)
    expect(ok(warrantyListQuerySchema, { limit: '101' })).toBe(false)
  })
})
