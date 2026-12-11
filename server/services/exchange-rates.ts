import { and, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../database'
import { fxRates } from '../database/schema'
import type { FxRateDto } from '#shared/types/domain'
import { convertFraction, fractionToDecimalString, parseRate, type Fraction } from '../utils/money'

/** fawazahmed0/exchange-api: primary CDN, then the README's fallback host. */
const providerUrls = [
  (base: string) => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${base}.json`,
  (base: string) => `https://latest.currency-api.pages.dev/v1/currencies/${base}.json`,
]
const staleAfterMs = 12 * 60 * 60 * 1000
// Avoid hitting a failing provider on every request; the last good rate is used meanwhile.
const retryAfterMs = 10 * 60 * 1000
// shortcut: per-instance backoff (Vercel runs many instances); move to a column if the provider starts rate-limiting.
const lastAttempt = new Map<string, number>()
/** A refreshed rate more than this fraction away from the stored one is treated as a bad feed and dropped. */
const maxRateJump = 0.5

export type Fetcher = (url: string) => Promise<unknown>

const defaultFetcher: Fetcher = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error(`Exchange API responded ${response.status}`)
  return response.json()
}

/** Stored rate: units of `quote` per one unit of `base`. */
export interface StoredRate {
  base: string
  quote: string
  rate: string
  observedAt: Date
}

/** Extracts `{ QUOTE: rate }` for `base` from a provider body; ignores malformed entries. */
export function parseProviderResponse(base: string, body: unknown): Map<string, string> {
  const table = (body as Record<string, unknown> | null)?.[base.toLowerCase()]
  const rates = new Map<string, string>()
  if (!table || typeof table !== 'object') return rates
  for (const [code, value] of Object.entries(table)) {
    if (/^[a-z]{3}$/.test(code) && typeof value === 'number' && Number.isFinite(value) && value > 0) {
      rates.set(code.toUpperCase(), String(value))
    }
  }
  return rates
}

async function refresh(base: string, now: Date, fetcher: Fetcher): Promise<boolean> {
  lastAttempt.set(base, now.getTime())
  for (const url of providerUrls) {
    try {
      const rates = parseProviderResponse(base, await fetcher(url(base.toLowerCase())))
      if (!rates.size) continue
      const stored = await db.select().from(fxRates).where(eq(fxRates.baseCurrency, base))
      const previous = new Map(stored.map((row) => [row.quoteCurrency, Number(row.rate)]))
      const rows = [...rates]
        .filter(([quote, rate]) => {
          if (quote === base) return false
          const old = previous.get(quote)
          // Keep the last good rate (it stays stale, so it is retried after the backoff) rather than trust an outlier.
          return !(old && Math.abs(Number(rate) / old - 1) > maxRateJump)
        })
        .map(([quote, rate]) => ({ baseCurrency: base, quoteCurrency: quote, rate, observedAt: now }))
      // One multi-row upsert: one round trip to Neon instead of one per currency.
      if (rows.length) {
        await db.insert(fxRates).values(rows)
          .onConflictDoUpdate({ target: [fxRates.baseCurrency, fxRates.quoteCurrency], set: { rate: sql`excluded.rate`, observedAt: sql`excluded.observed_at` } })
      }
      return true
    } catch {
      // Try the next host; callers fall back to the last stored rate.
    }
  }
  return false
}

async function readStored(base: string, quotes: string[]): Promise<Map<string, StoredRate>> {
  if (!quotes.length) return new Map()
  const rows = await db.select().from(fxRates)
    .where(and(eq(fxRates.baseCurrency, base), inArray(fxRates.quoteCurrency, quotes)))
  return new Map(rows.map((row) => [row.quoteCurrency, { base, quote: row.quoteCurrency, rate: row.rate, observedAt: row.observedAt }]))
}

/**
 * Latest stored rates from `base` to each quote (OQ-10: no per-record snapshot). Refreshes from the
 * provider when a rate is missing or stale; on failure keeps the last good rate (OQ-06), and a quote
 * that never had a rate is absent from the result (OQ-09).
 */
export async function getRates(base: string, quotes: string[], now = new Date(), fetcher: Fetcher = defaultFetcher): Promise<Map<string, StoredRate>> {
  const wanted = [...new Set(quotes)].filter((quote) => quote !== base)
  let stored = await readStored(base, wanted)
  const needsRefresh = wanted.some((quote) => {
    const rate = stored.get(quote)
    return !rate || now.getTime() - rate.observedAt.getTime() > staleAfterMs
  })
  const canRetry = now.getTime() - (lastAttempt.get(base) ?? 0) > retryAfterMs
  if (needsRefresh && canRetry && await refresh(base, now, fetcher)) stored = await readStored(base, wanted)
  return stored
}

/** Converts an exact amount in `from` to `to` using a rate stored with base `to`; null when no rate. */
export function convertWithStored(amount: Fraction, from: string, to: string, rates: Map<string, StoredRate>): Fraction | null {
  if (from === to) return amount
  const stored = rates.get(from)
  if (!stored) return null
  const perBase = parseRate(stored.rate)
  // Stored rate is `from` per one `to`; invert to get `to` per one `from`.
  return convertFraction(amount, from, to, { num: perBase.den, den: perBase.num })
}

/** Test hook: forget provider attempts so a new fetcher is tried immediately. */
export function resetProviderBackoff() {
  lastAttempt.clear()
}

/** Display form of a stored rate: units of `to` per one `from` (stored rates are `to`-based, so inverted). */
export function toFxRateDto(from: string, to: string, stored: StoredRate): FxRateDto {
  const perTo = parseRate(stored.rate)
  return { from, to, rate: fractionToDecimalString({ num: perTo.den, den: perTo.num }), observedAt: stored.observedAt.toISOString() }
}
