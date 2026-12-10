import type { H3Event } from 'h3'
import { eq } from 'drizzle-orm'
import { db } from '../database'
import { users } from '../database/schema'
import { fail, unauthenticatedMessage } from './errors'

/**
 * Owner identity always comes from the sealed session, never from the request.
 * A session sealed with an older sessionVersion (password changed since) or for a deleted user is cleared and rejected.
 */
export async function requireUserId(event: H3Event): Promise<string> {
  const { user, secure } = await requireUserSession(event)
  const row = db.select({ sessionVersion: users.sessionVersion }).from(users).where(eq(users.id, user.id)).get()
  if (!row || row.sessionVersion !== (secure?.sessionVersion ?? 0)) {
    await clearUserSession(event)
    fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
  }
  return user.id
}

/** Base URL for links in emails. Production must set APP_URL: the Host header is client-controlled and would let an attacker poison reset links. */
export function appUrl(event: H3Event): string {
  const configured = process.env.APP_URL?.replace(/\/+$/, '')
  if (configured) return configured
  if (import.meta.dev) return getRequestURL(event).origin
  throw createError({ statusCode: 500, message: 'APP_URL is not configured', data: { code: 'APP_URL_MISSING' } })
}
