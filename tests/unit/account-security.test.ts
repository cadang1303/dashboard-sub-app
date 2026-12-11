import { describe, expect, it } from 'vitest'
import { tokenTtlMinutes } from '#shared/constants'
import { useTestDb } from '../helpers/test-db'
import type { MailMessage } from '../../server/services/mail'
import * as schema from '../../server/database/schema'

const db = await useTestDb()
const { createUser, findUserById, toPublicUser } = await import('../../server/services/auth')
const sec = await import('../../server/services/account-security')

const now = new Date('2025-03-20T10:00:00Z')
const later = (ms: number) => new Date(now.getTime() + ms)
const ttlMs = tokenTtlMinutes * 60 * 1000
const inbox = () => {
  const sent: MailMessage[] = []
  return { sent, mailer: async (m: MailMessage) => { sent.push(m) } }
}
const tokenFrom = (m: MailMessage) => new URL(m.text.match(/https?:\/\/\S+/)![0]).searchParams.get('token')!

describe('email verification', () => {
  it('sends a TTL-limited single-use link and marks the account verified', async () => {
    const user = (await createUser('verify@example.test', 'h'))!
    const { sent, mailer } = inbox()
    expect(await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)).toBe(true)
    expect(sent[0]!.to).toBe('verify@example.test')
    expect(sent[0]!.text).toContain('https://app.test/verify-email?token=')
    const token = tokenFrom(sent[0]!)
    await sec.verifyEmail(token, later(ttlMs - 60 * 1000))
    expect(toPublicUser((await findUserById(user.id))!).emailVerified).toBe(true)
    await expect(sec.verifyEmail(token, later(ttlMs - 1))).rejects.toThrow(/không hợp lệ/)
    expect(await sec.sendVerificationEmail(user.id, 'https://app.test', later(10 * 60 * 1000), mailer)).toBe(false)
  })

  it('rejects an expired token and throttles resends', async () => {
    const user = (await createUser('expire@example.test', 'h'))!
    const { sent, mailer } = inbox()
    await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)
    expect(await sec.sendVerificationEmail(user.id, 'https://app.test', later(30 * 1000), mailer)).toBe(false)
    await expect(sec.verifyEmail(tokenFrom(sent[0]!), later(ttlMs))).rejects.toThrow(/hết hạn/)
    expect(toPublicUser((await findUserById(user.id))!).emailVerified).toBe(false)
  })

  it('supersedes the older link when a new one is sent', async () => {
    const user = (await createUser('supersede@example.test', 'h'))!
    const { sent, mailer } = inbox()
    await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)
    await sec.sendVerificationEmail(user.id, 'https://app.test', later(61 * 1000), mailer)
    await expect(sec.verifyEmail(tokenFrom(sent[0]!), later(62 * 1000))).rejects.toThrow()
    await sec.verifyEmail(tokenFrom(sent[1]!), later(62 * 1000))
  })
})

describe('password reset', () => {
  it('stays silent for unknown emails and resets with a valid token', async () => {
    const { sent, mailer } = inbox()
    await sec.requestPasswordReset('nobody@example.test', 'https://app.test', now, mailer)
    expect(sent).toHaveLength(0)
    const user = (await createUser('reset@example.test', 'old-hash'))!
    await sec.requestPasswordReset('RESET@example.test', 'https://app.test', now, mailer)
    const token = tokenFrom(sent[0]!)
    await expect(sec.verifyEmail(token, now)).rejects.toThrow() // wrong token type
    await sec.resetPassword(token, 'new-hash', later(60 * 1000))
    const row = (await findUserById(user.id))!
    expect(row.passwordHash).toBe('new-hash')
    expect(row.sessionVersion).toBe(0) // reset does not revoke sessions (UX spec)
    await expect(sec.resetPassword(token, 'again', later(2 * 60 * 1000))).rejects.toThrow()
  })

  it('stores only a hash of the token', async () => {
    const { sent, mailer } = inbox()
    await createUser('hash@example.test', 'h')
    await sec.requestPasswordReset('hash@example.test', 'https://app.test', now, mailer)
    const token = tokenFrom(sent[0]!)
    const stored = await db.select({ token_hash: schema.authTokens.tokenHash }).from(schema.authTokens)
    expect(stored.some((r) => r.token_hash === token)).toBe(false)
  })

  it('mails the owner of a taken email once per cooldown, without touching their reset link', async () => {
    const { sent, mailer } = inbox()
    await createUser('taken@example.test', 'h')
    await sec.requestPasswordReset('taken@example.test', 'https://app.test', now, mailer)
    const resetToken = tokenFrom(sent[0]!)
    await sec.notifyExistingAccount('taken@example.test', 'https://app.test', later(1000), mailer)
    await sec.notifyExistingAccount('taken@example.test', 'https://app.test', later(2000), mailer)
    expect(sent).toHaveLength(2) // reset + one notice; the second notice is inside its own cooldown
    expect(sent[1]!.text).toContain('đã có tài khoản')
    expect(sent[1]!.text).toContain('https://app.test/forgot-password')
    expect(sent[1]!.text).not.toContain('token=')
    await sec.resetPassword(resetToken, 'new-hash', later(3000)) // the pending reset link still works
  })

  it('does not spend the notice cooldown when sending fails', async () => {
    const { sent, mailer } = inbox()
    await createUser('flaky@example.test', 'h')
    const failing = async () => { throw new Error('provider down') }
    await expect(sec.notifyExistingAccount('flaky@example.test', 'https://app.test', now, failing)).rejects.toThrow('provider down')
    await sec.notifyExistingAccount('flaky@example.test', 'https://app.test', later(1000), mailer)
    expect(sent).toHaveLength(1)
  })

  it('sends one notice for concurrent registers and another after the cooldown', async () => {
    const { sent, mailer } = inbox()
    await createUser('race@example.test', 'h')
    // PGlite runs these one at a time; on Postgres the guarantee comes from the single conditional UPDATE, not from this test.
    await Promise.all([1, 2, 3].map(() => sec.notifyExistingAccount('race@example.test', 'https://app.test', now, mailer)))
    expect(sent).toHaveLength(1)
    await sec.notifyExistingAccount('race@example.test', 'https://app.test', later(sec.resendCooldownMs), mailer)
    expect(sent).toHaveLength(2)
    expect(sent[1]!.idempotencyKey).not.toBe(sent[0]!.idempotencyKey)
  })

  it('does nothing for an unknown email', async () => {
    const { sent, mailer } = inbox()
    await sec.notifyExistingAccount('nobody@example.test', 'https://app.test', now, mailer)
    expect(sent).toHaveLength(0)
  })
})

describe('change password', () => {
  it('bumps sessionVersion so every existing session is rejected', async () => {
    const user = (await createUser('change@example.test', 'h'))!
    expect((await findUserById(user.id))!.sessionVersion).toBe(0)
    await sec.changePassword(user.id, 'h2', now)
    const row = (await findUserById(user.id))!
    expect(row.sessionVersion).toBe(1)
    expect(row.passwordHash).toBe('h2')
  })
})
