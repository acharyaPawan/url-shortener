import type { ListShortUrlsResponse } from '@url-shortener/contracts'
import { HttpError, requestJson } from '../../../shared/api/http-client.ts'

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

  try {
    return await requestJson<ListShortUrlsResponse>(`/urls?${search.toString()}`)
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 404) {
      throw error
    }

    return requestJson<ListShortUrlsResponse>(`/urls?${search.toString()}`)
  }
}
