const decimalPattern = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/
export const minSqliteInteger = -(1n << 63n)
export const maxSqliteInteger = (1n << 63n) - 1n

export function assertSQLiteInteger(value: bigint): bigint {
  if (value < minSqliteInteger || value > maxSqliteInteger) {
    throw new RangeError(
      `Minor-unit amount is outside SQLite's signed 64-bit integer range (${minSqliteInteger} to ${maxSqliteInteger})`,
    )
  }
  return value
}

export function getCurrencyFractionDigits(currency: string): number {
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new RangeError('Currency must be a three-letter uppercase code')
  }

  try {
    const supportedValuesOf = (
      Intl as unknown as { supportedValuesOf?: (key: 'currency') => string[] }
    ).supportedValuesOf
    if (supportedValuesOf && !supportedValuesOf('currency').includes(currency)) {
      throw new RangeError(`Unsupported currency code: ${currency}`)
    }

    const fractionDigits = new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).resolvedOptions().maximumFractionDigits
    if (typeof fractionDigits !== 'number') {
      throw new RangeError('Currency fraction digits are unavailable')
    }
    return fractionDigits
  } catch {
    throw new RangeError(`Unsupported currency code: ${currency}`)
  }
}

export function parseDecimalToMinorUnits(
  decimalAmount: string,
  currency: string,
): bigint {
  if (!decimalPattern.test(decimalAmount)) {
    throw new RangeError('Amount must be a plain decimal string')
  }

  const fractionDigits = getCurrencyFractionDigits(currency)
  const negative = decimalAmount.startsWith('-')
  const unsigned = negative ? decimalAmount.slice(1) : decimalAmount
  const [whole = '0', fraction = ''] = unsigned.split('.')
  if (fraction.length > fractionDigits) {
    throw new RangeError(`Amount exceeds ${fractionDigits} fractional digits for ${currency}`)
  }

  const scale = 10n ** BigInt(fractionDigits)
  const minorUnits = BigInt(whole) * scale
    + BigInt(fraction.padEnd(fractionDigits, '0') || '0')
  return assertSQLiteInteger(negative ? -minorUnits : minorUnits)
}

export function minorUnitsToDecimalString(
  minorUnits: bigint,
  currency: string,
): string {
  assertSQLiteInteger(minorUnits)
  const fractionDigits = getCurrencyFractionDigits(currency)
  const scale = 10n ** BigInt(fractionDigits)
  const negative = minorUnits < 0n
  const absolute = negative ? -minorUnits : minorUnits
  const whole = absolute / scale
  const fraction = absolute % scale
  const sign = negative ? '-' : ''

  if (fractionDigits === 0) return `${sign}${whole}`
  return `${sign}${whole}.${fraction.toString().padStart(fractionDigits, '0')}`
}

/** Exact non-negative fraction of minor units; rounded only when displayed or compared (OQ-04). */
export interface Fraction {
  num: bigint
  den: bigint
}

function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b]
  return a < 0n ? -a : a
}

export function reduce({ num, den }: Fraction): Fraction {
  const divisor = gcd(num, den) || 1n
  return { num: num / divisor, den: den / divisor }
}

export function addFractions(a: Fraction, b: Fraction): Fraction {
  return reduce({ num: a.num * b.den + b.num * a.den, den: a.den * b.den })
}

/** Half-up rounding to whole minor units (inputs are non-negative). */
export function roundHalfUp({ num, den }: Fraction): bigint {
  if (num < 0n || den <= 0n) throw new RangeError('roundHalfUp expects a non-negative fraction')
  return (2n * num + den) / (2n * den)
}

/** Parses a positive rate such as "25432.1", "3.93e-5" or "1E+3" into an exact fraction. */
export function parseRate(rate: string): Fraction {
  const match = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(rate.trim())
  if (!match) throw new RangeError(`Invalid exchange rate: ${rate}`)
  const [, whole, fraction = '', exponentText = '0'] = match
  const exponent = Number(exponentText) - fraction.length
  let num = BigInt(whole! + fraction)
  let den = 1n
  if (exponent >= 0) num *= 10n ** BigInt(exponent)
  else den = 10n ** BigInt(-exponent)
  if (num === 0n) throw new RangeError('Exchange rate must be positive')
  return reduce({ num, den })
}

/**
 * Converts an exact amount (in `from` minor units) to `to` minor units with `rate` = units of `to`
 * per one unit of `from`. Result stays exact; call roundHalfUp once on the final value.
 */
export function convertFraction(amount: Fraction, from: string, to: string, rate: Fraction): Fraction {
  const fromScale = 10n ** BigInt(getCurrencyFractionDigits(from))
  const toScale = 10n ** BigInt(getCurrencyFractionDigits(to))
  return reduce({ num: amount.num * rate.num * toScale, den: amount.den * rate.den * fromScale })
}

/** Non-negative fraction as a decimal string with up to `maxDigits` decimals, half-up, trailing zeros trimmed. */
export function fractionToDecimalString(fraction: Fraction, maxDigits = 6): string {
  const scale = 10n ** BigInt(maxDigits)
  const scaled = roundHalfUp({ num: fraction.num * scale, den: fraction.den })
  const decimals = (scaled % scale).toString().padStart(maxDigits, '0').replace(/0+$/, '')
  return decimals ? `${scaled / scale}.${decimals}` : `${scaled / scale}`
}

/** Monthly share of a billing amount as an exact fraction (yearly ÷ 12, no rounding). */
export function monthlyFraction(amountMinor: bigint, billingCycle: 'MONTHLY' | 'YEARLY'): Fraction {
  return { num: amountMinor, den: billingCycle === 'YEARLY' ? 12n : 1n }
}
