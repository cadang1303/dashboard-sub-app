import { sendVerificationEmail } from '../../../services/account-security'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  try {
    return { data: { sent: await sendVerificationEmail(userId, appUrl(event)) } }
  } catch (error) {
    console.error('[mail] verification email failed:', (error as Error).message)
    throw createError({ statusCode: 502, message: 'Không gửi được email lúc này. Vui lòng thử lại sau.', data: { code: 'MAIL_FAILED' } })
  }
})
