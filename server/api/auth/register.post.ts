import { registerSchema } from '#shared/schemas/auth'
import { notifyExistingAccount, sendVerificationEmail } from '../../services/account-security'
import { createUser } from '../../services/auth'

export default defineEventHandler(async (event) => {
  const { email, password } = await readValidatedJson(event, registerSchema)
  const user = createUser(email, await hashPassword(password))
  // Same reply for new and taken emails (no account enumeration); the mail tells the real owner which case it was.
  // Not awaited, so delivery time does not leak either; verification does not gate access, the user can resend from Bảo mật.
  const sending = Promise.resolve()
    .then(() => user ? sendVerificationEmail(user.id, appUrl(event)) : notifyExistingAccount(email, appUrl(event)))
    .catch((error: Error) => console.error('[mail] registration email failed:', error.message))
  event.waitUntil(sending)
  // Registration routes to Login; no session is created here.
  setResponseStatus(event, 201)
  return { data: { message: 'Kiểm tra email để xác minh tài khoản, rồi đăng nhập.' } }
})
