import { sendVerificationEmail } from '../../../services/account-security'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  // Outside the try: a missing APP_URL is a config error (500), not a mail failure.
  const base = appUrl(event)
  try {
    return { data: { sent: await sendVerificationEmail(userId, base) } }
  } catch (error) {
    console.error('[mail] verification email failed:', (error as Error).message)
    fail(502, 'MAIL_FAILED', 'Không gửi được email lúc này. Vui lòng thử lại sau.')
  }
})
