import { registerSchema } from '#shared/schemas/auth'
import { notifyExistingAccount, sendVerificationEmail } from '../../services/account-security'
import { createUser } from '../../services/auth'

export default defineEventHandler(async (event) => {
  const { email, password } = await readValidatedJson(event, registerSchema)
  // Before creating the user, so a missing APP_URL fails as a 500 instead of being logged as a mail error.
  const base = appUrl(event)
  const user = await createUser(email, await hashPassword(password))
  // Same reply for new and taken emails (no account enumeration); the mail tells the real owner which case it was.
  // Not awaited, so delivery time does not leak either; verification does not gate access, the user can resend from Bảo mật.
  const sending = Promise.resolve()
    .then(async () => {
      if (user) await sendVerificationEmail(user.id, base)
      else await notifyExistingAccount(email, base)
    })
    .catch((error: Error) => console.error('[mail] registration email failed:', error.message))
  event.waitUntil(sending)
  // Registration routes to Login; no session is created here.
  setResponseStatus(event, 201)
  return { data: { message: 'Kiểm tra email để xác minh tài khoản, rồi đăng nhập.' } }
})
