import { createShortUrlWithRetry, findShortUrlByOriginalUrl } from "../repositories/short-url.repository.js"

export type ShortUrlRecord = {
  id: number
  alias: string
  originalUrl: string
  createdAt: Date
}

export const shortenUrl = async (originalUrl: string): Promise<ShortUrlRecord> => {
  const existing = await findShortUrlByOriginalUrl(originalUrl)
  if (existing) return existing

  return createShortUrlWithRetry(originalUrl)
}