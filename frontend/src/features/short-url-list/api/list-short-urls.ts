import type { ListShortUrlsResponse } from '@url-shortener/contracts'
import { requestJson } from '../../../shared/api/http-client.ts'

type ListShortUrlsParams = {
  limit: number
  offset: number
}

export const listShortUrls = async (
  params: ListShortUrlsParams,
): Promise<ListShortUrlsResponse> => {
  const search = new URLSearchParams({
    limit: String(params.limit),
    offset: String(params.offset),
  })

  return requestJson<ListShortUrlsResponse>(`/urls?${search.toString()}`)
}
