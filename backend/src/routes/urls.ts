import { Hono } from 'hono'
import { jsonError } from '../lib/http-errors.js'

export const urlRoutes = new Hono()

urlRoutes.post('/', async (c) => {
  // TODO: Add request body validation for URL input.
  // TODO: Plug in rate-limiter middleware/service.
  // TODO: Generate alias and persist URL in DB.
  const body = await c.req.json().catch(() => ({}))
  const shouldStubRateLimit = body?.simulateRateLimit === true

  if (shouldStubRateLimit) {
    c.header('Retry-After', '34')
    return c.json(
      {
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many URL shortening requests.',
        retryAfterSeconds: 34,
      },
      429,
    )
  }

  return c.json(
    {
      id: '123',
      alias: 'a1B2c3',
      originalUrl: 'https://example.com/very/long/path',
      shortUrl: `${new URL(c.req.url).origin}/a1B2c3`,
      createdAt: '2026-02-27T00:00:00.000Z',
    },
    201,
  )
})

urlRoutes.get('/', (c) => {
  // TODO: Add pagination validation and query parsing.
  // TODO: Fetch URL list and aggregated click counts from DB.
  return c.json({
    items: [
      {
        id: '123',
        alias: 'a1B2c3',
        originalUrl: 'https://example.com/very/long/path',
        shortUrl: `${new URL(c.req.url).origin}/a1B2c3`,
        createdAt: '2026-02-27T00:00:00.000Z',
        totalClicks: 12,
      },
    ],
    pagination: {
      limit: 50,
      offset: 0,
      total: 1,
    },
  })
})

urlRoutes.get('/:alias', (c) => {
  // TODO: Validate alias shape and load URL detail from DB.
  const alias = c.req.param('alias')
  const validAlias = /^[A-Za-z0-9]{6}$/.test(alias)

  if (!validAlias) {
    return c.json(
      jsonError('ALIAS_NOT_FOUND', 'Short URL alias does not exist.'),
      404,
    )
  }

  return c.json({
    id: '123',
    alias,
    originalUrl: 'https://example.com/very/long/path',
    shortUrl: `${new URL(c.req.url).origin}/${alias}`,
    createdAt: '2026-02-27T00:00:00.000Z',
    totalClicks: 12,
  })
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
