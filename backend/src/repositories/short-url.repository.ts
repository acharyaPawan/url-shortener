import { randomBytes } from 'node:crypto'
import { and, desc, eq, gte, lt, sql } from 'drizzle-orm'
import { db } from '../db/index.js'
import { shortUrls, urlClicks } from '../db/schema.js'
import { isUniqueViolation } from '../utils/postgres-code.js'
import { generateAlias } from '../utils/shorten-url.js'
const MAX_ALIAS_ATTEMPTS = 8



export type ShortUrlRecord = {
  id: number
  alias: string
  originalUrl: string
  createdAt: Date
}

export type ShortUrlWithClicksRecord = ShortUrlRecord & {
  totalClicks: number
}

export const findShortUrlByOriginalUrl = async (
  originalUrl: string,
): Promise<ShortUrlRecord | undefined> => {
  const rows = await db
    .select({
      id: shortUrls.id,
      alias: shortUrls.alias,
      originalUrl: shortUrls.originalUrl,
      createdAt: shortUrls.createdAt,
    })
    .from(shortUrls)
    .where(eq(shortUrls.originalUrl, originalUrl))
    .limit(1)

  return rows[0]
}

export const findShortUrlByAliasWithClicks = async (
  alias: string,
): Promise<ShortUrlWithClicksRecord | undefined> => {
  const rows = await db
    .select({
      id: shortUrls.id,
      alias: shortUrls.alias,
      originalUrl: shortUrls.originalUrl,
      createdAt: shortUrls.createdAt,
      totalClicks: sql<number>`count(${urlClicks.id})::int`,
    })
    .from(shortUrls)
    .leftJoin(urlClicks, eq(urlClicks.shortUrlId, shortUrls.id))
    .where(eq(shortUrls.alias, alias))
    .groupBy(
      shortUrls.id,
      shortUrls.alias,
      shortUrls.originalUrl,
      shortUrls.createdAt,
    )
    .limit(1)

  return rows[0]
}

export const findShortUrlByAlias = async (
  alias: string,
): Promise<ShortUrlRecord | undefined> => {
  const rows = await db
    .select({
      id: shortUrls.id,
      alias: shortUrls.alias,
      originalUrl: shortUrls.originalUrl,
      createdAt: shortUrls.createdAt,
    })
    .from(shortUrls)
    .where(eq(shortUrls.alias, alias))
    .limit(1)

  return rows[0]
}

export const insertShortUrl = async (payload: {
  alias: string
  originalUrl: string
}): Promise<ShortUrlRecord> => {
  const rows = await db
    .insert(shortUrls)
    .values(payload)
    .returning({
      id: shortUrls.id,
      alias: shortUrls.alias,
      originalUrl: shortUrls.originalUrl,
      createdAt: shortUrls.createdAt,
    })

  return rows[0]
}

export const createShortUrlWithRetry = async (
  originalUrl: string,
): Promise<ShortUrlRecord> => {
  for (let attempt = 1; attempt <= MAX_ALIAS_ATTEMPTS; attempt++) {
    try {
      return await insertShortUrl({ alias: generateAlias(), originalUrl })
    } catch (error) {
      if (isUniqueViolation(error)) {
        continue
      }
      throw error
    }
  }

  throw new Error('Failed to generate a unique alias after multiple attempts.')
}

export const listShortUrlsWithClicks = async (params: {
  limit: number
  offset: number
}): Promise<ShortUrlWithClicksRecord[]> => {
  const { limit, offset } = params
  const rows = await db
    .select({
      id: shortUrls.id,
      alias: shortUrls.alias,
      originalUrl: shortUrls.originalUrl,
      createdAt: shortUrls.createdAt,
      totalClicks: sql<number>`count(${urlClicks.id})::int`,
    })
    .from(shortUrls)
    .leftJoin(urlClicks, eq(urlClicks.shortUrlId, shortUrls.id))
    .groupBy(
      shortUrls.id,
      shortUrls.alias,
      shortUrls.originalUrl,
      shortUrls.createdAt,
    )
    .orderBy(desc(shortUrls.createdAt))
    .limit(limit)
    .offset(offset)

  return rows
}

export const countShortUrls = async (): Promise<number> => {
  const rows = await db
    .select({
      total: sql<number>`count(*)::int`,
    })
    .from(shortUrls)

  return rows[0]?.total ?? 0
}

export const insertUrlClick = async (shortUrlId: number): Promise<void> => {
  await db.insert(urlClicks).values({
    shortUrlId,
  })
}

export const listUrlClickTimestampsInRange = async (params: {
  shortUrlId: number
  fromInclusive: Date
  toExclusive: Date
}): Promise<Date[]> => {
  const { shortUrlId, fromInclusive, toExclusive } = params

  const rows = await db
    .select({
      clickedAt: urlClicks.clickedAt,
    })
    .from(urlClicks)
    .where(
      and(
        eq(urlClicks.shortUrlId, shortUrlId),
        gte(urlClicks.clickedAt, fromInclusive),
        lt(urlClicks.clickedAt, toExclusive),
      ),
    )

  return rows.map((row) => row.clickedAt)
}
