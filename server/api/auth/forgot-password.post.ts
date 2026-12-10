import { forgotPasswordSchema } from '#shared/schemas/auth'
import { requestPasswordReset } from '../../services/account-security'

export default defineEventHandler(async (event) => {
  const { email } = await readValidatedJson(event, forgotPasswordSchema)
  // Not awaited: the reply must not reveal (by error or by timing) whether the account exists.
  const sending = Promise.resolve()
    .then(() => requestPasswordReset(email, appUrl(event)))
    .catch((error: Error) => console.error('[mail] password reset email failed:', error.message))
  event.waitUntil(sending)
  setResponseStatus(event, 202)
  return { data: { message: 'Nếu email đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu trong vài phút.' } }
})
