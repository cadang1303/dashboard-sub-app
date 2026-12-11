import { verifyEmailSchema } from '#shared/schemas/auth'
import { verifyEmail } from '../../../services/account-security'

export default defineEventHandler(async (event) => {
  const { token } = await readValidatedJson(event, verifyEmailSchema)
  await verifyEmail(token)
  setResponseStatus(event, 204)
  return null
})
