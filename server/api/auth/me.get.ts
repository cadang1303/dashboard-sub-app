import { findUserById, toPublicUser } from '../../services/auth'

export default defineEventHandler(async (event) => {
  const user = await findUserById(await requireUserId(event))
  if (!user) {
    // Only reachable if the account is deleted between requireUserId and this read; drop the stale cookie.
    await clearUserSession(event)
    fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
  }
  return { data: toPublicUser(user) }
})
