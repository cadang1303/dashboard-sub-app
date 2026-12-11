import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitUntil } from '@vercel/functions'

vi.mock('nitropack/runtime', () => ({ defineNitroPlugin: (plugin: unknown) => plugin }))
const { default: plugin } = await import('../../server/plugins/vercel-wait-until') as unknown as {
  default: (nitro: { hooks: { hook: (name: string, fn: (event: { context: Record<string, unknown> }) => void) => void } }) => void
}

function runRequestHook(context: Record<string, unknown>) {
  plugin({ hooks: { hook: (name, fn) => { if (name === 'request') fn({ context }) } } })
  return context
}

afterEach(() => vi.unstubAllEnvs())

describe('vercel waitUntil plugin', () => {
  it('hands Vercel waitUntil to the event on Vercel only', () => {
    vi.stubEnv('VERCEL', '')
    expect(runRequestHook({}).waitUntil).toBeUndefined()
    vi.stubEnv('VERCEL', '1')
    expect(runRequestHook({}).waitUntil).toBe(waitUntil)
  })

  it('never overwrites a platform waitUntil', () => {
    vi.stubEnv('VERCEL', '1')
    const existing = () => {}
    expect(runRequestHook({ waitUntil: existing }).waitUntil).toBe(existing)
  })
})
