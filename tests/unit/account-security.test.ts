import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import type { MailMessage } from '../../server/services/mail'

const db = await useTestDb('myr-sec-')
const { createUser, findUserById, toPublicUser } = await import('../../server/services/auth')
const sec = await import('../../server/services/account-security')

const now = new Date('2025-03-20T10:00:00Z')
const later = (ms: number) => new Date(now.getTime() + ms)
const inbox = () => {
  const sent: MailMessage[] = []
  return { sent, mailer: async (m: MailMessage) => { sent.push(m) } }
}
const tokenFrom = (m: MailMessage) => new URL(m.text.match(/https?:\/\/\S+/)![0]).searchParams.get('token')!

describe('email verification', () => {
  it('sends a 15-minute single-use link and marks the account verified', async () => {
    const user = createUser('verify@example.test', 'h')!
    const { sent, mailer } = inbox()
    expect(await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)).toBe(true)
    expect(sent[0]!.to).toBe('verify@example.test')
    expect(sent[0]!.text).toContain('https://app.test/verify-email?token=')
    const token = tokenFrom(sent[0]!)
    sec.verifyEmail(token, later(14 * 60 * 1000))
    expect(toPublicUser(findUserById(user.id)!).emailVerified).toBe(true)
    expect(() => sec.verifyEmail(token, later(15 * 60 * 1000 - 1))).toThrow(/không hợp lệ/)
    expect(await sec.sendVerificationEmail(user.id, 'https://app.test', later(10 * 60 * 1000), mailer)).toBe(false)
  })

  it('rejects an expired token and throttles resends', async () => {
    const user = createUser('expire@example.test', 'h')!
    const { sent, mailer } = inbox()
    await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)
    expect(await sec.sendVerificationEmail(user.id, 'https://app.test', later(30 * 1000), mailer)).toBe(false)
    expect(() => sec.verifyEmail(tokenFrom(sent[0]!), later(15 * 60 * 1000))).toThrow(/hết hạn/)
    expect(toPublicUser(findUserById(user.id)!).emailVerified).toBe(false)
  })

  it('supersedes the older link when a new one is sent', async () => {
    const user = createUser('supersede@example.test', 'h')!
    const { sent, mailer } = inbox()
    await sec.sendVerificationEmail(user.id, 'https://app.test', now, mailer)
    await sec.sendVerificationEmail(user.id, 'https://app.test', later(61 * 1000), mailer)
    expect(() => sec.verifyEmail(tokenFrom(sent[0]!), later(62 * 1000))).toThrow()
    sec.verifyEmail(tokenFrom(sent[1]!), later(62 * 1000))
  })
})

describe('password reset', () => {
  it('stays silent for unknown emails and resets with a valid token', async () => {
    const { sent, mailer } = inbox()
    await sec.requestPasswordReset('nobody@example.test', 'https://app.test', now, mailer)
    expect(sent).toHaveLength(0)
    const user = createUser('reset@example.test', 'old-hash')!
    await sec.requestPasswordReset('RESET@example.test', 'https://app.test', now, mailer)
    const token = tokenFrom(sent[0]!)
    expect(() => sec.verifyEmail(token, now)).toThrow() // wrong token type
    sec.resetPassword(token, 'new-hash', later(60 * 1000))
    const row = findUserById(user.id)!
    expect(row.passwordHash).toBe('new-hash')
    expect(row.sessionVersion).toBe(0) // reset does not revoke sessions (UX spec)
    expect(() => sec.resetPassword(token, 'again', later(2 * 60 * 1000))).toThrow()
  })

  it('stores only a hash of the token', async () => {
    const { sent, mailer } = inbox()
    createUser('hash@example.test', 'h')
    await sec.requestPasswordReset('hash@example.test', 'https://app.test', now, mailer)
    const token = tokenFrom(sent[0]!)
    const stored = db.$client.prepare('select token_hash from auth_tokens').all() as { token_hash: string }[]
    expect(stored.some((r) => r.token_hash === token)).toBe(false)
  })

  it('mails the owner of a taken email once per cooldown, with a reset link', async () => {
    const { sent, mailer } = inbox()
    createUser('taken@example.test', 'h')
    await sec.notifyExistingAccount('taken@example.test', 'https://app.test', now, mailer)
    await sec.notifyExistingAccount('taken@example.test', 'https://app.test', later(1000), mailer)
    expect(sent).toHaveLength(1)
    expect(sent[0]!.text).toContain('đã có tài khoản')
    expect(tokenFrom(sent[0]!)).toBeTruthy()
  })
})

describe('change password', () => {
  it('bumps sessionVersion so every existing session is rejected', () => {
    const user = createUser('change@example.test', 'h')!
    expect(findUserById(user.id)!.sessionVersion).toBe(0)
    sec.changePassword(user.id, 'h2', now)
    const row = findUserById(user.id)!
    expect(row.sessionVersion).toBe(1)
    expect(row.passwordHash).toBe('h2')
  })
})
