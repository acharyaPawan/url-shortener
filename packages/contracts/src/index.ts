export type ApiErrorCode =
  | 'INVALID_URL'
  | 'INVALID_PAGINATION'
  | 'ALIAS_NOT_FOUND'
  | 'INTERNAL_SERVER_ERROR'
  | 'RATE_LIMIT_EXCEEDED'

export type ApiErrorResponse = {
  error: ApiErrorCode
  message: string
}

export type CreateShortUrlRequest = {
  url: string
}

export type ShortUrlItem = {
  id: string
  alias: string
  originalUrl: string
  shortUrl: string
  createdAt: string
}

export type CreateShortUrlResponse = ShortUrlItem

export type ListShortUrlsQuery = {
  limit?: number
  offset?: number
}

export type ListShortUrlsItem = ShortUrlItem & {
  totalClicks: number
}

export type ListShortUrlsResponse = {
  items: ListShortUrlsItem[]
  pagination: {
    limit: number
    offset: number
    total: number
  }
}

export type UrlAnalyticsSeriesPoint = {
  date: string
  clicks: number
}

export type UrlAnalyticsResponse = {
  alias: string
  range: {
    days: number
    from: string
    to: string
    timezone: 'UTC'
  }
  series: UrlAnalyticsSeriesPoint[]
  totalClicks: number
}
