import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { shortUrls } from '../db/schema.js'
import { isUniqueViolation } from '../utils/postgres-code.js'
import { generateAlias } from '../utils/shorten-url.js'
const MAX_ALIAS_ATTEMPTS = 8



export type ShortUrlRecord = {
  id: number
  alias: string
  originalUrl: string
  createdAt: Date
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


