import type { ListShortUrlsResponse } from '@url-shortener/contracts'
import { requestJson } from '../../../shared/api/http-client.ts'

export const listShortUrls = async (): Promise<ListShortUrlsResponse> => {
  return requestJson<ListShortUrlsResponse>('/urls?limit=100&offset=0')
}
