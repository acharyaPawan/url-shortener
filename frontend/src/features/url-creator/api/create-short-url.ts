import type { CreateShortUrlRequest, CreateShortUrlResponse } from '@url-shortener/contracts'
import { HttpError, requestJson } from '../../../shared/api/http-client.ts'

export const createShortUrl = async (
  payload: CreateShortUrlRequest,
): Promise<CreateShortUrlResponse> => {
  try {
    return await requestJson<CreateShortUrlResponse>('/shorten', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 404) {
      throw error
    }

    return requestJson<CreateShortUrlResponse>('/urls/shorten', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }
}
