import type { UrlAnalyticsResponse } from '@url-shortener/contracts'
import { HttpError, requestJson } from '../../../shared/api/http-client.ts'

export const getShortUrlAnalytics = async (alias: string): Promise<UrlAnalyticsResponse> => {
  try {
    return await requestJson<UrlAnalyticsResponse>(`/urls/${alias}/analytics`)
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 404) {
      throw error
    }

    return requestJson<UrlAnalyticsResponse>(`/urls/${alias}/analytics`)
  }
}
