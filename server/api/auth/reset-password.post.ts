import { resetPasswordSchema } from '#shared/schemas/auth'
import { resetPassword } from '../../services/account-security'

export default defineEventHandler(async (event) => {
  const { token, password } = await readValidatedJson(event, resetPasswordSchema)
  await resetPassword(token, await hashPassword(password))
  setResponseStatus(event, 204)
  return null
})
