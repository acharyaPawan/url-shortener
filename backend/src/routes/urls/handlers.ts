import type {
  CreateShortUrlResponse,
  ListShortUrlsResponse,
  UrlAnalyticsResponse,
} from '@url-shortener/contracts'
import { jsonError } from '../../lib/http-errors.js'
import {
  createShortUrlWithRetry,
  countShortUrls,
  findShortUrlByAlias,
  findShortUrlByOriginalUrl,
  insertUrlClick,
  listShortUrlsWithClicks,
  listUrlClickTimestampsInRange,
} from '../../repositories/short-url.repository.js'
import { addUtcDays, ANALYTICS_DAYS, formatUtcDate, startOfUtcDay } from '../../utils/analytics-helper.js'
import { to } from '../../utils/to.js'

export const createShortUrlHandler = async (c: any) => {
  const { url } = c.req.valid('json')
  const [existingErr, existing] = await to(findShortUrlByOriginalUrl(url))

  if (existingErr) {
    console.error('Failed to check existing shortened URL', existingErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to shorten URL.'),
      500,
    )
  }

  if (existing) {
    const response: CreateShortUrlResponse = {
      id: String(existing.id),
      alias: existing.alias,
      originalUrl: existing.originalUrl,
      shortUrl: `${new URL(c.req.url).origin}/urls/${existing.alias}`,
      createdAt: existing.createdAt.toISOString(),
    }

    return c.json(response, 201)
  }

  const [shortenErr, row] = await to(createShortUrlWithRetry(url))

  if (shortenErr || !row) {
    console.error('Failed to shorten URL', shortenErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to shorten URL.'),
      500,
    )
  }

  const response: CreateShortUrlResponse = {
    id: String(row.id),
    alias: row.alias,
    originalUrl: row.originalUrl,
    shortUrl: `${new URL(c.req.url).origin}/urls/${row.alias}`,
    createdAt: row.createdAt.toISOString(),
  }

  return c.json(response, 201)
}

export const listShortUrlsHandler = async (c: any) => {
  const { limit, offset } = c.req.valid('query')
  const [listErr, rows] = await to(listShortUrlsWithClicks({ limit, offset }))

  if (listErr) {
    console.error('Failed to fetch short URLs', listErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to fetch shortened URLs.'),
      500,
    )
  }

  const [countErr, total] = await to(countShortUrls())
  if (countErr) {
    console.error('Failed to count short URLs', countErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to fetch shortened URLs.'),
      500,
    )
  }

  const response: ListShortUrlsResponse = {
    items: rows.map((row) => ({
      id: String(row.id),
      alias: row.alias,
      originalUrl: row.originalUrl,
      shortUrl: `${new URL(c.req.url).origin}/urls/${row.alias}`,
      createdAt: row.createdAt.toISOString(),
      totalClicks: row.totalClicks,
    })),
    pagination: {
      limit,
      offset,
      total,
    },
  }

  return c.json(response)
}

export const redirectShortUrlHandler = async (c: any) => {
  const { alias } = c.req.valid('param')
  const [fetchErr, row] = await to(findShortUrlByAlias(alias))

  if (fetchErr) {
    console.error('Failed to fetch short URL by alias', fetchErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to resolve short URL.'),
      500,
    )
  }

  if (!row) {
    return c.json(
      jsonError('ALIAS_NOT_FOUND', 'Short URL alias does not exist.'),
      404,
    )
  }

  const [clickErr] = await to(insertUrlClick(row.id))
  if (clickErr) {
    console.error('Failed to track click for alias', clickErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to track short URL click.'),
      500,
    )
  }

  return c.redirect(row.originalUrl, 302)
}

export const getShortUrlAnalyticsHandler = async (c: any) => {
  const { alias } = c.req.valid('param')
  const [fetchErr, shortUrl] = await to(findShortUrlByAlias(alias))

  if (fetchErr) {
    console.error('Failed to resolve alias for analytics', fetchErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to fetch analytics.'),
      500,
    )
  }

  if (!shortUrl) {
    return c.json(
      jsonError('ALIAS_NOT_FOUND', 'Short URL alias does not exist.'),
      404,
    )
  }

  const todayStartUtc = startOfUtcDay(new Date())
  const fromUtc = addUtcDays(todayStartUtc, -(ANALYTICS_DAYS - 1))
  const toExclusiveUtc = addUtcDays(todayStartUtc, 1)

  const [clicksErr, clickTimestamps] = await to(
    listUrlClickTimestampsInRange({
      shortUrlId: shortUrl.id,
      fromInclusive: fromUtc,
      toExclusive: toExclusiveUtc,
    }),
  )

  if (clicksErr) {
    console.error('Failed to query click timestamps for analytics', clicksErr)
    return c.json(
      jsonError('INTERNAL_SERVER_ERROR', 'Failed to fetch analytics.'),
      500,
    )
  }

  const clickCountByDate = new Map<string, number>()
  for (const clickedAt of clickTimestamps) {
    const dateKey = formatUtcDate(clickedAt)
    clickCountByDate.set(dateKey, (clickCountByDate.get(dateKey) ?? 0) + 1)
  }

  const series = Array.from({ length: ANALYTICS_DAYS }, (_, index) => {
    const day = addUtcDays(fromUtc, index)
    const dateKey = formatUtcDate(day)
    return {
      date: dateKey,
      clicks: clickCountByDate.get(dateKey) ?? 0,
    }
  })

  const totalClicks = series.reduce((sum, point) => sum + point.clicks, 0)

  const response: UrlAnalyticsResponse = {
    alias,
    range: {
      days: ANALYTICS_DAYS,
      from: formatUtcDate(fromUtc),
      to: formatUtcDate(todayStartUtc),
      timezone: 'UTC',
    },
    series,
    totalClicks,
  }

  return c.json(response)
}
