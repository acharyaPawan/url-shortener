import type { Context, MiddlewareHandler } from 'hono'
import { z } from 'zod'
import { getConnInfo } from '@hono/node-server/conninfo'


export type RateLimitOptions = {
  windowMs: number // length of window
  max: number // limit
  cleanupIntervalMs?: number // when to cleanup
  entryTtlMs?: number //when to remove the entry during cleanup
}

const rateLimitOptionsSchema = z
  .object({
    windowMs: z.number().int().positive(),
    max: z.number().int().positive(),
    cleanupIntervalMs: z.number().int().positive().optional(),
    entryTtlMs: z.number().int().positive().optional(),
  })
  .strict()

type Entry = {
  timestamps: number[]
  lastSeen: number
}

export function createSlidingWindowRateLimiter(
  opts: RateLimitOptions,
): MiddlewareHandler {
  const parsed = rateLimitOptionsSchema.parse(opts)

  const windowMs = parsed.windowMs
  const max = parsed.max
  const cleanupIntervalMs = parsed.cleanupIntervalMs ?? 30_000
  const entryTtlMs = parsed.entryTtlMs ?? 10 * windowMs //Tells when an entry is stale enough to delete
  const store = new Map<string, Entry>()

  let lastCleanup = 0

  const cleanup = (now: number): void => {
    if (now - lastCleanup < cleanupIntervalMs) return
    lastCleanup = now

    for (const [key, entry] of store.entries()) {
      if (now - entry.lastSeen > entryTtlMs) {
        store.delete(key)
      }
    }
  }


  // Remove the IPv4-mapped IPv6 prefix "::ffff:" from an IP address string, if present.
  const normalizeIp = (ip: string): string =>
    ip.startsWith('::ffff:') ? ip.slice(7) : ip

  function getClientIp(c: Context): string {
    const forwardedFor = c.req.header('x-forwarded-for')
    if (forwardedFor) {
      const firstIp = forwardedFor.split(',')[0]?.trim()
      if (firstIp) {
        return normalizeIp(firstIp)
      }
    }

    const realIp = c.req.header('x-real-ip')
    if (realIp?.trim()) {
      return normalizeIp(realIp.trim())
    }

    const cloudflareIp = c.req.raw.headers.get('cf-connecting-ip')
    if (cloudflareIp?.trim()) {
      return normalizeIp(cloudflareIp.trim())
    }

    // If not behind proxy like nginx, this will be effective.
    const clientIp = getConnInfo(c).remote.address
    console.debug(`Request comming from address ${clientIp}`)
    if (clientIp) {
      return clientIp;
    }

    return 'unknown'
  }

  return async (c, next) => {
    const now = Date.now()
    cleanup(now)

    const key = getClientIp(c)
    const entry = store.get(key) ?? { timestamps: [], lastSeen: now }
    entry.lastSeen = now

    // Drop events at or before cutoff to keep (cutoff, now] in window.
    const cutoff = now - windowMs
    while (entry.timestamps.length > 0 && entry.timestamps[0] <= cutoff) {
      entry.timestamps.shift()
    }

    if (entry.timestamps.length >= max) {
      const oldest = entry.timestamps[0]
      const retryAt = oldest + windowMs
      const retryAfterSeconds = Math.max(1, Math.ceil((retryAt - now) / 1000))

      c.header('Retry-After', String(retryAfterSeconds))
      c.header('X-RateLimit-Limit', String(max))
      c.header('X-RateLimit-Remaining', '0')

      return c.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many URL shortening requests.',
          retryAfterSeconds,
        },
        429,
      )
    }

    entry.timestamps.push(now)
    store.set(key, entry)

    c.header('X-RateLimit-Limit', String(max))
    c.header('X-RateLimit-Remaining', String(max - entry.timestamps.length))

    await next()
  }
}
