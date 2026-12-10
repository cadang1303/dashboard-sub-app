import { loginSchema } from '#shared/schemas/auth'
import { findUserByEmail, toPublicUser } from '../../services/auth'

export default defineEventHandler(async (event) => {
  const { email, password } = await readValidatedJson(event, loginSchema)
  const user = findUserByEmail(email)
  // Hash anyway for unknown emails so response time does not reveal which accounts exist.
  const valid = user ? await verifyPassword(user.passwordHash, password) : (await hashPassword(password), false)
  if (!user || !valid) {
    throw createError({ statusCode: 401, message: 'Email hoặc mật khẩu không đúng.', data: { code: 'INVALID_CREDENTIALS' } })
  }
  // Replace, not merge, so no data from a previous session survives login.
  await replaceUserSession(event, { user: { id: user.id, email: user.email }, secure: { sessionVersion: user.sessionVersion } })
  return { data: toPublicUser(user) }
})
