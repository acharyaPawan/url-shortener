import { z } from 'zod';
const rateLimitOptionsSchema = z
    .object({
    windowMs: z.number().int().positive(),
    max: z.number().int().positive(),
    keyFn: z
        .custom((value) => value === undefined || typeof value === 'function')
        .optional(),
    cleanupIntervalMs: z.number().int().positive().optional(),
    entryTtlMs: z.number().int().positive().optional(),
})
    .strict();
const normalizeIp = (ip) => ip.startsWith('::ffff:') ? ip.slice(7) : ip;
const defaultKeyFn = (c) => {
    const forwardedFor = c.req.header('x-forwarded-for');
    const realIp = c.req.header('x-real-ip');
    const rawIp = c.req.raw.headers.get('cf-connecting-ip');
    if (forwardedFor) {
        const firstIp = forwardedFor.split(',')[0]?.trim();
        if (firstIp)
            return normalizeIp(firstIp);
    }
    if (realIp?.trim())
        return normalizeIp(realIp.trim());
    if (rawIp?.trim())
        return normalizeIp(rawIp.trim());
    return 'unknown';
};
export function createSlidingWindowRateLimiter(opts) {
    const parsed = rateLimitOptionsSchema.parse(opts);
    const windowMs = parsed.windowMs;
    const max = parsed.max;
    const keyFn = parsed.keyFn ?? defaultKeyFn;
    const cleanupIntervalMs = parsed.cleanupIntervalMs ?? 30_000;
    const entryTtlMs = parsed.entryTtlMs ?? 10 * windowMs;
    const store = new Map();
    let lastCleanup = 0;
    const cleanup = (now) => {
        if (now - lastCleanup < cleanupIntervalMs)
            return;
        lastCleanup = now;
        for (const [key, entry] of store.entries()) {
            if (now - entry.lastSeen > entryTtlMs) {
                store.delete(key);
            }
        }
    };
    return async (c, next) => {
        const now = Date.now();
        cleanup(now);
        const key = keyFn(c);
        const entry = store.get(key) ?? { timestamps: [], lastSeen: now };
        entry.lastSeen = now;
        // Drop events at or before cutoff to keep (cutoff, now] in window.
        const cutoff = now - windowMs;
        while (entry.timestamps.length > 0 && entry.timestamps[0] <= cutoff) {
            entry.timestamps.shift();
        }
        if (entry.timestamps.length >= max) {
            const oldest = entry.timestamps[0];
            const retryAt = oldest + windowMs;
            const retryAfterSeconds = Math.max(1, Math.ceil((retryAt - now) / 1000));
            c.header('Retry-After', String(retryAfterSeconds));
            c.header('X-RateLimit-Limit', String(max));
            c.header('X-RateLimit-Remaining', '0');
            return c.json({
                error: 'RATE_LIMIT_EXCEEDED',
                message: 'Too many URL shortening requests.',
                retryAfterSeconds,
            }, 429);
        }
        entry.timestamps.push(now);
        store.set(key, entry);
        c.header('X-RateLimit-Limit', String(max));
        c.header('X-RateLimit-Remaining', String(max - entry.timestamps.length));
        await next();
    };
}
