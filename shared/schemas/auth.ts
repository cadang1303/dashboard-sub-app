import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Email quá dài.')
  .pipe(z.email('Nhập email hợp lệ.'))

// Upper bound keeps scrypt hashing cheap against oversized bodies.
export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .max(256, 'Mật khẩu tối đa 256 ký tự.')
  .regex(/[a-z]/, 'Mật khẩu cần ít nhất một chữ thường.')
  .regex(/[A-Z]/, 'Mật khẩu cần ít nhất một chữ hoa.')
  .regex(/\d/, 'Mật khẩu cần ít nhất một chữ số.')

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

// Login only checks presence so the policy is not revealed for existing accounts.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Nhập mật khẩu.').max(256, 'Mật khẩu tối đa 256 ký tự.'),
})

const tokenSchema = z.string().trim().min(20, 'Liên kết không hợp lệ.').max(200, 'Liên kết không hợp lệ.')

export const verifyEmailSchema = z.object({ token: tokenSchema })
export const forgotPasswordSchema = z.object({ email: emailSchema })
export const resetPasswordSchema = z.object({ token: tokenSchema, password: passwordSchema })
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại.').max(256, 'Mật khẩu tối đa 256 ký tự.'),
  newPassword: passwordSchema,
})
