import { createHash, randomBytes } from 'node:crypto'
import { and, desc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { tokenTtlMinutes } from '#shared/constants'
import { db } from '../database'
import type { Tx } from './records'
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
export async function issueToken(userId: string, type: TokenType, now = new Date()): Promise<string | null> {
  return db.transaction(async (tx) => {
    // Lock the user row so concurrent requests run the cooldown check one at a time.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update')
    const [latest] = await tx.select({ createdAt: authTokens.createdAt }).from(authTokens)
      .where(and(eq(authTokens.userId, userId), eq(authTokens.type, type)))
      .orderBy(desc(authTokens.createdAt)).limit(1)
    if (latest && now.getTime() - latest.createdAt.getTime() < resendCooldownMs) return null
    const token = randomBytes(32).toString('base64url')
    await tx.update(authTokens).set({ consumedAt: now })
      .where(and(eq(authTokens.userId, userId), eq(authTokens.type, type), isNull(authTokens.consumedAt)))
    await tx.insert(authTokens).values({ userId, type, tokenHash: hashToken(token), expiresAt: new Date(now.getTime() + tokenTtlMs), createdAt: now })
    return token
  })
}

/** Consumes a valid token atomically; expired, used, superseded or unknown tokens all give the same 400. */
export async function consumeToken(token: string, type: TokenType, now = new Date(), tx: Tx | typeof db = db): Promise<string> {
  const [row] = await tx.update(authTokens).set({ consumedAt: now })
    .where(and(eq(authTokens.tokenHash, hashToken(token)), eq(authTokens.type, type), isNull(authTokens.consumedAt), gt(authTokens.expiresAt, now)))
    .returning({ userId: authTokens.userId })
  return row?.userId ?? fail(400, 'TOKEN_INVALID', 'Liên kết không hợp lệ hoặc đã hết hạn.')
}

const link = (appUrl: string, path: string, token: string) => `${appUrl}${path}?token=${encodeURIComponent(token)}`

/** Returns false when nothing was sent (already verified or cooldown); throws if the mail provider fails. */
export async function sendVerificationEmail(userId: string, appUrl: string, now = new Date(), mailer: Mailer = sendMail): Promise<boolean> {
  const user = await findUserById(userId)
  if (!user || user.emailVerifiedAt) return false
  const token = await issueToken(user.id, 'EMAIL_VERIFICATION', now)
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

// Token and user change commit together, so a dropped connection cannot burn the token without applying it.
export async function verifyEmail(token: string, now = new Date()) {
  await db.transaction(async (tx) => {
    const userId = await consumeToken(token, 'EMAIL_VERIFICATION', now, tx)
    await tx.update(users).set({ emailVerifiedAt: now, updatedAt: now }).where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)))
  })
}

/** Always resolves the same way for unknown emails, so the response never reveals whether an account exists. */
export async function requestPasswordReset(email: string, appUrl: string, now = new Date(), mailer: Mailer = sendMail): Promise<void> {
  const user = await findUserByEmail(email)
  const token = user && await issueToken(user.id, 'PASSWORD_RESET', now)
  if (!user || !token) return
  await mailer(linkEmail(user.email, {
    subject: 'Đặt lại mật khẩu MyRenewals',
    intro: 'Có yêu cầu đặt lại mật khẩu cho tài khoản MyRenewals của bạn.',
    action: 'Đặt lại mật khẩu',
    url: link(appUrl, '/reset-password', token),
    idempotencyKey: `reset-${hashToken(token)}`,
  }))
}

/**
 * Register on a taken email: tell the owner by mail instead of telling the caller. Informational only: it issues no
 * token, so a stranger registering someone's email cannot cancel their pending reset link or block a new one.
 */
export async function notifyExistingAccount(email: string, appUrl: string, now = new Date(), mailer: Mailer = sendMail): Promise<void> {
  const user = await findUserByEmail(email)
  if (!user) return
  const nowMs = now.getTime()
  // Claim the cooldown in one conditional UPDATE, so concurrent registers on any instance send once.
  const [claimed] = await db.update(users).set({ existsNoticeAt: now })
    .where(and(eq(users.id, user.id), or(isNull(users.existsNoticeAt), lte(users.existsNoticeAt, new Date(nowMs - resendCooldownMs)))))
    .returning({ id: users.id })
  if (!claimed) return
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
    // Give the cooldown back so a retry can send, unless a newer notice has claimed it meanwhile.
    await db.update(users).set({ existsNoticeAt: user.existsNoticeAt }).where(and(eq(users.id, user.id), eq(users.existsNoticeAt, now)))
    throw error
  }
}

/** Per product spec, reset does not revoke other sessions; only change-password does. */
export async function resetPassword(token: string, passwordHash: string, now = new Date()) {
  await db.transaction(async (tx) => {
    const userId = await consumeToken(token, 'PASSWORD_RESET', now, tx)
    await tx.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, userId))
  })
}

/** Sets the new hash and bumps sessionVersion, which invalidates every existing session including the caller's. */
export async function changePassword(userId: string, passwordHash: string, now = new Date()) {
  await db.update(users).set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: now }).where(eq(users.id, userId))
}
