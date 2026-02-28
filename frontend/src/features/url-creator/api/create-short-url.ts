import type { CreateShortUrlRequest, CreateShortUrlResponse } from '@url-shortener/contracts'
import { requestJson } from '../../../shared/api/http-client.ts'

export const createShortUrl = async (
  payload: CreateShortUrlRequest,
): Promise<CreateShortUrlResponse> => {
  return requestJson<CreateShortUrlResponse>('/urls/shorten', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
