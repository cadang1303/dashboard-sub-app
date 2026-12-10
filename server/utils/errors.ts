import { createError } from 'h3'

export const validationMessage = 'Dữ liệu không hợp lệ.'
export const unauthenticatedMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'

/** Throws the API error envelope `{ statusCode, message, data: { code, details? } }`; machine meaning lives in `code`. */
export function fail(statusCode: number, code: string, message: string, details?: { path: string, message: string }[]): never {
  throw createError({ statusCode, message, data: { code, details } })
}

export function invalidField(path: string, message: string): never {
  return fail(400, 'VALIDATION_ERROR', validationMessage, [{ path, message }])
}
