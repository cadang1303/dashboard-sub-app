import { Resend } from 'resend'
import { tokenTtlMinutes } from '#shared/constants'

export interface MailMessage {
  to: string
  subject: string
  text: string
  html: string
  /** Same key within 24h makes Resend send at most once (safe to retry). */
  idempotencyKey: string
}
export type Mailer = (message: MailMessage) => Promise<void>

let client: Resend | undefined

/** Sends through Resend; throws on failure so callers decide what the user may see. Never logs the API key. */
export const sendMail: Mailer = async (message) => {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('RESEND_API_KEY is not set')
  client ??= new Resend(apiKey)
  const { idempotencyKey, ...payload } = message
  // shortcut: onboarding@resend.dev only delivers to the Resend account owner; set MAIL_FROM to a verified-domain sender for real users.
  const from = process.env.MAIL_FROM || 'MyRenewals <onboarding@resend.dev>'
  const { error } = await client.emails.send({ from, ...payload }, { idempotencyKey })
  if (error) throw new Error(`Resend ${error.name}: ${error.message}`)
}

const tokenNote = `Liên kết có hiệu lực trong ${tokenTtlMinutes} phút và chỉ dùng được một lần. Nếu bạn không yêu cầu, hãy bỏ qua email này.`

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export interface LinkEmailContent {
  subject: string
  intro: string
  action: string
  url: string
  idempotencyKey: string
  /** Defaults to the single-use token note. */
  note?: string
}

export function linkEmail(to: string, { subject, intro, action, url, idempotencyKey, note = tokenNote }: LinkEmailContent): MailMessage {
  return {
    to,
    subject,
    idempotencyKey,
    text: `${intro}\n\n${action}: ${url}\n\n${note}\n\n— MyRenewals`,
    html: `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(url)}">${escapeHtml(action)}</a></p><p style="color:#5b6b7f">${escapeHtml(note)}</p><p>— MyRenewals</p>`,
  }
}
