import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ApiErrorResponse, CreateShortUrlResponse } from '@url-shortener/contracts'
import { createShortUrl } from '../api/create-short-url.ts'
import { HttpError, RequestTimeoutError } from '../../../shared/api/http-client.ts'
import { to } from '../../../utils/to.ts'
import { shortUrlListQueryKey } from '../../short-url-list/model/use-short-url-list.ts'

export type UrlCreatorError =
  | {
      type: 'rate_limit'
      message: string
      retryAfterSeconds: number
    }
  | {
      type: 'api'
      message: string
    }

type RateLimitErrorResponse = ApiErrorResponse & {
  retryAfterSeconds?: number
}

const getErrorMessage = (fallback: string, value: unknown): string => {
  if (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  ) {
    return value.message
  }

  return fallback
}

const toCreatorError = (error: unknown): UrlCreatorError => {
  if (error instanceof HttpError) {
    const message = getErrorMessage('Request failed.', error.data)
    const responseData = error.data as RateLimitErrorResponse | undefined

    if (error.status === 429) {
      const retryAfterSeconds =
        typeof responseData?.retryAfterSeconds === 'number'
          ? responseData.retryAfterSeconds
          : Number(error.headers.get('Retry-After') ?? 0)

      return {
        type: 'rate_limit',
        message,
        retryAfterSeconds: Math.max(1, retryAfterSeconds),
      }
    }

    return { type: 'api', message }
  }

  if (error instanceof RequestTimeoutError) {
    return {
      type: 'api',
      message: 'Request timed out. Please try again.',
    }
  }

  if (error instanceof TypeError) {
    return {
      type: 'api',
      message: 'Network error. Please check your connection and try again.',
    }
  }

  return {
    type: 'api',
    message: 'Unexpected error. Please try again.',
  }
}

export const useCreateShortUrl = () => {
  const queryClient = useQueryClient()

  return useMutation<CreateShortUrlResponse, UrlCreatorError, string>({
    networkMode: 'always',
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: shortUrlListQueryKey })
    },
    mutationFn: async (url) => {
      const [error, response] = await to(createShortUrl({ url }))

      if (error || !response) {
        throw toCreatorError(error)
      }

      return response
    },
  })
}
