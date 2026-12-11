import { changePasswordSchema } from '#shared/schemas/auth'
import { changePassword } from '../../services/account-security'
import { findUserById } from '../../services/auth'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const { currentPassword, newPassword } = await readValidatedJson(event, changePasswordSchema)
  const user = (await findUserById(userId))!
  if (!(await verifyPassword(user.passwordHash, currentPassword))) {
    invalidField('currentPassword', 'Mật khẩu hiện tại không đúng.')
  }
  await changePassword(userId, await hashPassword(newPassword))
  // Every session is revoked, this one included; the client routes to Login.
  await clearUserSession(event)
  setResponseStatus(event, 204)
  return null
})
