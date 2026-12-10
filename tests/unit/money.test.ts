import { describe, expect, it } from 'vitest'
import {
  fractionToDecimalString,
  maxSqliteInteger,
  minSqliteInteger,
  minorUnitsToDecimalString,
  parseDecimalToMinorUnits,
} from '../../server/utils/money'

describe('parseDecimalToMinorUnits', () => {
  it('scales by the currency fraction digits', () => {
    expect(parseDecimalToMinorUnits('12.34', 'USD')).toBe(1234n)
    expect(parseDecimalToMinorUnits('12.3', 'USD')).toBe(1230n)
    expect(parseDecimalToMinorUnits('1000', 'VND')).toBe(1000n)
    expect(parseDecimalToMinorUnits('1.234', 'KWD')).toBe(1234n)
  })

  it('rejects excess precision instead of rounding', () => {
    expect(() => parseDecimalToMinorUnits('12.345', 'USD')).toThrow(RangeError)
    expect(() => parseDecimalToMinorUnits('1.5', 'VND')).toThrow(RangeError)
  })

  it('rejects non-plain decimals and bad currency codes', () => {
    expect(() => parseDecimalToMinorUnits('1e3', 'USD')).toThrow(RangeError)
    expect(() => parseDecimalToMinorUnits('01', 'USD')).toThrow(RangeError)
    expect(() => parseDecimalToMinorUnits('1', 'usd')).toThrow(RangeError)
    expect(() => parseDecimalToMinorUnits('1', 'XYZ')).toThrow(RangeError)
  })

  it('enforces the signed 64-bit SQLite range', () => {
    expect(parseDecimalToMinorUnits('9223372036854775807', 'VND')).toBe(maxSqliteInteger)
    expect(parseDecimalToMinorUnits('-9223372036854775808', 'VND')).toBe(minSqliteInteger)
    expect(() => parseDecimalToMinorUnits('9223372036854775808', 'VND')).toThrow(RangeError)
  })
})

describe('minorUnitsToDecimalString', () => {
  it('round-trips with padding and sign', () => {
    expect(minorUnitsToDecimalString(-5n, 'USD')).toBe('-0.05')
    expect(minorUnitsToDecimalString(1234n, 'USD')).toBe('12.34')
    expect(minorUnitsToDecimalString(1000n, 'VND')).toBe('1000')
  })
})

describe('fractionToDecimalString', () => {
  it('rounds half-up to 6 digits and trims trailing zeros', () => {
    expect(fractionToDecimalString({ num: 1n, den: 3n })).toBe('0.333333')
    expect(fractionToDecimalString({ num: 2n, den: 3n })).toBe('0.666667')
    expect(fractionToDecimalString({ num: 1n, den: 8n })).toBe('0.125')
    expect(fractionToDecimalString({ num: 25000n, den: 1n })).toBe('25000')
    expect(fractionToDecimalString({ num: 19999995n, den: 10000000n })).toBe('2')
  })
})
