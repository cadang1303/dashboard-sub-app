import { findUserById, toPublicUser } from '../../services/auth'

export default defineEventHandler(async (event) => {
  const user = findUserById(await requireUserId(event))
  if (!user) {
    // Account no longer exists: drop the stale cookie.
    await clearUserSession(event)
    fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
  }
  return { data: toPublicUser(user) }
})
