import { randomBytes } from 'node:crypto'
import { Hono } from 'hono'
import { validator } from 'hono/validator'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/index.js'
import { shortUrls } from '../db/schema.js'
import { jsonError } from '../lib/http-errors.js'
import { createSlidingWindowRateLimiter } from '../lib/sliding-window-rate-limiter.js'
import { to } from '../utils/to.js'

export const urlRoutes = new Hono()
const createShortUrlRateLimiter = createSlidingWindowRateLimiter({
  windowMs: 60_000,
  max: 5,
})

const createShortUrlBodySchema = z
  .object({
    url: z.url().min(1),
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

const ALIAS_LENGTH = 6
const ALIAS_CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const MAX_ALIAS_ATTEMPTS = 8
const PG_UNIQUE_VIOLATION = '23505'

const generateAlias = (): string => {
  const bytes = randomBytes(ALIAS_LENGTH)
  let alias = ''

  for (const byte of bytes) {
    alias += ALIAS_CHARSET[byte % ALIAS_CHARSET.length]
  }

  return alias
}

const isUniqueViolation = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false
  const code = Reflect.get(error, 'code')
  return code === PG_UNIQUE_VIOLATION
}

const createShortUrl = async (originalUrl: string) => {
  for (let attempt = 1; attempt <= MAX_ALIAS_ATTEMPTS; attempt++) {
    const alias = generateAlias()

    const [insertErr, rows] = await to(
      db
        .insert(shortUrls)
        .values({
          alias,
          originalUrl,
        })
        .returning({
          id: shortUrls.id,
          alias: shortUrls.alias,
          originalUrl: shortUrls.originalUrl,
          createdAt: shortUrls.createdAt,
        }),
    )

    if (!insertErr) {
      return rows[0]
    }

    if (isUniqueViolation(insertErr)) {
      continue
    }

    throw insertErr
  }

  throw new Error('Failed to generate a unique alias after multiple attempts.')
}

urlRoutes.post(
  '/shorten',
  createShortUrlRateLimiter,
  createShortUrlBodyValidator,
  async (c) => {
    const { url } = c.req.valid('json')
    const [existingErr, existingRows] = await to(
      db
        .select({
          id: shortUrls.id,
          alias: shortUrls.alias,
          originalUrl: shortUrls.originalUrl,
          createdAt: shortUrls.createdAt,
        })
        .from(shortUrls)
        .where(eq(shortUrls.originalUrl, url))
        .limit(1),
    )

    if (existingErr) {
      console.error('Failed to query existing short URL', existingErr)
      return c.json(
        jsonError('INTERNAL_SERVER_ERROR', 'Failed to shorten URL.'),
        500,
      )
    }

    let row = existingRows[0]
    if (!row) {
      const [createErr, created] = await to(createShortUrl(url))
      if (createErr) {
        console.error('Failed to create short URL', createErr)
        return c.json(
          jsonError('INTERNAL_SERVER_ERROR', 'Failed to shorten URL.'),
          500,
        )
      }
      row = created
    }

    if (!row) {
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
        shortUrl: `${new URL(c.req.url).origin}/redirect/${row.alias}`,
        createdAt: row.createdAt.toISOString(),
      },
      201,
    )
  },
)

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
