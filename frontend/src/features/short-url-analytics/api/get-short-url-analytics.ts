import type { UrlAnalyticsResponse } from '@url-shortener/contracts'
import { requestJson } from '../../../shared/api/http-client.ts'

export const getShortUrlAnalytics = async (alias: string): Promise<UrlAnalyticsResponse> => {
  return requestJson<UrlAnalyticsResponse>(`/urls/${alias}/analytics`)
}
