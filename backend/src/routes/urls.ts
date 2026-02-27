import { Hono } from 'hono'
import { validator } from 'hono/validator'
import { z } from 'zod'
import { jsonError } from '../lib/http-errors.js'
import { createSlidingWindowRateLimiter } from '../lib/sliding-window-rate-limiter.js'
import {
  countShortUrls,
  findShortUrlByAlias,
  listShortUrlsWithClicks,
  insertUrlClick,
} from '../repositories/short-url.repository.js'
import { to } from '../utils/to.js'
import { shortenUrl } from '../services/urls.service.js'

export const urlRoutes = new Hono()
const createShortUrlRateLimiter = createSlidingWindowRateLimiter({
  windowMs: 60_000,
  max: 5,
})

const createShortUrlBodySchema = z
  .object({
    url: z.string().url().min(1),
  })
  .strict()

const createShortUrlBodyValidator = validator('json', (value, c) => {
  const bodyResult = createShortUrlBodySchema.safeParse(value)

  if (!bodyResult.success) {
    return c.json(
      jsonError('INVALID_URL', 'A valid URL is required.'),
      400,
    )
  }

  return bodyResult.data
})

const listShortUrlsQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })
  .strict()

const listShortUrlsQueryValidator = validator('query', (value, c) => {
  const parsed = listShortUrlsQuerySchema.safeParse(value)

  if (!parsed.success) {
    return c.json(
      jsonError('INVALID_PAGINATION', 'Query params limit/offset are invalid.'),
      400,
    )
  }

  return {
    limit: parsed.data.limit ?? 50,
    offset: parsed.data.offset ?? 0,
  }
})

const aliasParamSchema = z
  .object({
    alias: z.string().regex(/^[A-Za-z0-9]{6}$/),
  })
  .strict()

const aliasParamValidator = validator('param', (value, c) => {
  const parsed = aliasParamSchema.safeParse(value)

  if (!parsed.success) {
    return c.json(
      jsonError('ALIAS_NOT_FOUND', 'Short URL alias does not exist.'),
      404,
    )
  }

  return parsed.data
})

urlRoutes.post(
  '/shorten',
  createShortUrlRateLimiter,
  createShortUrlBodyValidator,
  async (c) => {
    const { url } = c.req.valid('json')
    const [shortenErr, row] = await to(shortenUrl(url))

    if (shortenErr || !row) {
      console.error('Failed to shorten URL', shortenErr)
      return c.json(
        jsonError('INTERNAL_SERVER_ERROR', 'Failed to shorten URL.'),
        500,
      )
    }

    return c.json(
      {
        id: String(row.id),
        alias: row.alias,
        originalUrl: row.originalUrl,
        shortUrl: `${new URL(c.req.url).origin}/urls/${row.alias}`,
        createdAt: row.createdAt.toISOString(),
      },
      201,
    )
  },
)

urlRoutes.get('/', listShortUrlsQueryValidator, async (c) => {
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

  return c.json({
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
  })
})

urlRoutes.get('/:alias', aliasParamValidator, async (c) => {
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
})

urlRoutes.get('/:alias/analytics', (c) => {
  // TODO: Validate alias and aggregate click events by day from DB.
  const alias = c.req.param('alias')

  return c.json({
    alias,
    range: {
      days: 7,
      from: '2026-02-21',
      to: '2026-02-27',
      timezone: 'UTC',
    },
    series: [
      { date: '2026-02-21', clicks: 0 },
      { date: '2026-02-22', clicks: 2 },
      { date: '2026-02-23', clicks: 1 },
      { date: '2026-02-24', clicks: 0 },
      { date: '2026-02-25', clicks: 3 },
      { date: '2026-02-26', clicks: 4 },
      { date: '2026-02-27', clicks: 2 },
    ],
    totalClicks: 12,
  })
})
