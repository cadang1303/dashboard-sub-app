import { defaultTimezone } from '#shared/constants'
import type { UseFetchOptions } from '#app'

// An expired session mid-visit: reload so SSR re-reads the (now empty) session and the guard shows Login.
function onResponseError({ response }: { response: Response }) {
  if (response.status === 401 && import.meta.client) reloadNuxtApp({ path: '/login' })
}

export function useApiFetch<T>(url: string | (() => string), options: UseFetchOptions<T> = {}) {
  return useFetch(url, { ...options, onResponseError })
}

/** For mutations triggered by user actions (client only). */
export const apiFetch = $fetch.create({ onResponseError })

export interface ApiErrorBody {
  message?: string
  data?: { code?: string, details?: { path: string, message: string }[] }
}

export function apiError(error: unknown): ApiErrorBody {
  return (error as { data?: ApiErrorBody })?.data ?? {}
}

export function useAccountTimezone() {
  const { data } = useApiFetch<{ data: { timezone: string } }>('/api/auth/me', { key: 'account-me' })
  return computed(() => data.value?.data.timezone ?? defaultTimezone)
}
