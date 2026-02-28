import type { ApiErrorResponse } from '@url-shortener/contracts'

export const jsonError = (
  error: ApiErrorResponse['error'],
  message: string,
): ApiErrorResponse => ({
  error,
  message,
})
