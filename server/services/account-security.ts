import { createHash, randomBytes } from 'node:crypto'
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm'
import { tokenTtlMinutes } from '#shared/constants'
import { db } from '../database'
import { authTokens, users } from '../database/schema'
import { findUserByEmail, findUserById } from './auth'
import { linkEmail, sendMail, type Mailer } from './mail'
import { fail } from '../utils/errors'

type TokenType = (typeof authTokens.$inferSelect)['type']

export const tokenTtlMs = tokenTtlMinutes * 60 * 1000
/** Minimum gap between emails of one type to one account, so the public forms cannot be used to flood an inbox. */
export const resendCooldownMs = 60 * 1000

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/**
 * Issues a single-use token (only its hash is stored) and supersedes older unused tokens of the same type.
 * Returns null while the cooldown is running.
 */
export function issueToken(userId: string, type: TokenType, now = new Date()): string | null {
  const latest = db.select({ createdAt: authTokens.createdAt }).from(authTokens)
    .where(and(eq(authTokens.userId, userId), eq(authTokens.type, type)))
    .orderBy(desc(authTokens.createdAt)).get()
  if (latest && now.getTime() - latest.createdAt.getTime() < resendCooldownMs) return null
  const token = randomBytes(32).toString('base64url')
  db.transaction((tx) => {
    tx.update(authTokens).set({ consumedAt: now })
      .where(and(eq(authTokens.userId, userId), eq(authTokens.type, type), isNull(authTokens.consumedAt))).run()
    tx.insert(authTokens).values({ userId, type, tokenHash: hashToken(token), expiresAt: new Date(now.getTime() + tokenTtlMs), createdAt: now }).run()
  })
  return token
}

/** Consumes a valid token atomically; expired, used, superseded or unknown tokens all give the same 400. */
export function consumeToken(token: string, type: TokenType, now = new Date()): string {
  const row = db.update(authTokens).set({ consumedAt: now })
    .where(and(eq(authTokens.tokenHash, hashToken(token)), eq(authTokens.type, type), isNull(authTokens.consumedAt), gt(authTokens.expiresAt, now)))
    .returning({ userId: authTokens.userId }).get()
  return row?.userId ?? fail(400, 'TOKEN_INVALID', 'Liên kết không hợp lệ hoặc đã hết hạn.')
}

const link = (appUrl: string, path: string, token: string) => `${appUrl}${path}?token=${encodeURIComponent(token)}`

/** Returns false when nothing was sent (already verified or cooldown); throws if the mail provider fails. */
export async function sendVerificationEmail(userId: string, appUrl: string, now = new Date(), mailer: Mailer = sendMail): Promise<boolean> {
  const user = findUserById(userId)
  if (!user || user.emailVerifiedAt) return false
  const token = issueToken(user.id, 'EMAIL_VERIFICATION', now)
  if (!token) return false
  await mailer(linkEmail(user.email, {
    subject: 'Xác minh email MyRenewals',
    intro: 'Xác nhận địa chỉ email cho tài khoản MyRenewals của bạn.',
    action: 'Xác minh email',
    url: link(appUrl, '/verify-email', token),
    idempotencyKey: `verify-${hashToken(token)}`,
  }))
  return true
}

export function verifyEmail(token: string, now = new Date()) {
  const userId = consumeToken(token, 'EMAIL_VERIFICATION', now)
  db.update(users).set({ emailVerifiedAt: now, updatedAt: now }).where(and(eq(users.id, userId), isNull(users.emailVerifiedAt))).run()
}

/** Always resolves the same way for unknown emails, so the response never reveals whether an account exists. */
export async function requestPasswordReset(email: string, appUrl: string, now = new Date(), mailer: Mailer = sendMail): Promise<void> {
  const user = findUserByEmail(email)
  const token = user && issueToken(user.id, 'PASSWORD_RESET', now)
  if (!user || !token) return
  await mailer(linkEmail(user.email, {
    subject: 'Đặt lại mật khẩu MyRenewals',
    intro: 'Có yêu cầu đặt lại mật khẩu cho tài khoản MyRenewals của bạn.',
    action: 'Đặt lại mật khẩu',
    url: link(appUrl, '/reset-password', token),
    idempotencyKey: `reset-${hashToken(token)}`,
  }))
}

// shortcut: per-process memory, so the cooldown resets on restart and is not shared across instances; move to the DB if the app scales out.
const lastExistsNotice = new Map<string, number>()

/**
 * Register on a taken email: tell the owner by mail instead of telling the caller. Informational only: it issues no
 * token, so a stranger registering someone's email cannot cancel their pending reset link or block a new one.
 */
export async function notifyExistingAccount(email: string, appUrl: string, now = new Date(), mailer: Mailer = sendMail): Promise<void> {
  const user = findUserByEmail(email)
  if (!user) return
  const nowMs = now.getTime()
  const last = lastExistsNotice.get(user.id)
  if (last !== undefined && nowMs - last < resendCooldownMs) return
  // Drop expired entries so the map holds only accounts noticed within the last cooldown window.
  for (const [id, at] of lastExistsNotice) if (nowMs - at >= resendCooldownMs) lastExistsNotice.delete(id)
  // Set before the await so concurrent registers send once; cleared on failure so a retry can send.
  lastExistsNotice.set(user.id, nowMs)
  try {
    await mailer(linkEmail(user.email, {
      subject: 'Email này đã có tài khoản MyRenewals',
      intro: 'Có người vừa đăng ký MyRenewals bằng email này nhưng bạn đã có tài khoản. Nếu quên mật khẩu, bạn có thể yêu cầu đặt lại.',
      action: 'Quên mật khẩu',
      url: `${appUrl}/forgot-password`,
      idempotencyKey: `exists-${user.id}-${Math.floor(nowMs / resendCooldownMs)}`,
      note: 'Nếu bạn không đăng ký, hãy bỏ qua email này; tài khoản của bạn không thay đổi.',
    }))
  } catch (error) {
    lastExistsNotice.delete(user.id)
    throw error
  }
}

/** Per product spec, reset does not revoke other sessions; only change-password does. */
export function resetPassword(token: string, passwordHash: string, now = new Date()) {
  const userId = consumeToken(token, 'PASSWORD_RESET', now)
  db.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, userId)).run()
}

/** Sets the new hash and bumps sessionVersion, which invalidates every existing session including the caller's. */
export function changePassword(userId: string, passwordHash: string, now = new Date()) {
  db.update(users).set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: now }).where(eq(users.id, userId)).run()
}
