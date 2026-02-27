import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, test } from 'node:test'
import { Hono } from 'hono'
import { createSlidingWindowRateLimiter } from '../src/lib/sliding-window-rate-limiter.js'

describe('createSlidingWindowRateLimiter', { concurrency: 1 }, () => {
  let fakeNow = 0
  const originalDateNow = Date.now

  before(() => {
    Date.now = () => fakeNow
  })

  after(() => {
    Date.now = originalDateNow
  })

  beforeEach(() => {
    fakeNow = 0
  })

  const createTestApp = (windowMs = 60_000, max = 5) => {
    const app = new Hono()
    const limiter = createSlidingWindowRateLimiter({ windowMs, max })

    app.use('/shorten', limiter)
    app.post('/shorten', (c) => c.json({ ok: true }))

    return app
  }

  test('allows up to max requests and blocks the next one', async () => {
    const app = createTestApp()
    const ip = '203.0.113.10'

    for (let i = 1; i <= 5; i++) {
      const res = await app.request('http://localhost/shorten', {
        method: 'POST',
        headers: {
          'x-forwarded-for': ip,
        },
      })

      assert.equal(res.status, 200)
      assert.equal(res.headers.get('x-ratelimit-limit'), '5')
      assert.equal(res.headers.get('x-ratelimit-remaining'), String(5 - i))
    }

    const blocked = await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: {
        'x-forwarded-for': ip,
      },
    })

    assert.equal(blocked.status, 429)
    assert.equal(blocked.headers.get('x-ratelimit-limit'), '5')
    assert.equal(blocked.headers.get('x-ratelimit-remaining'), '0')
    assert.equal(blocked.headers.get('retry-after'), '60')

    const body = await blocked.json()
    assert.equal(body.error, 'RATE_LIMIT_EXCEEDED')
    assert.equal(body.retryAfterSeconds, 60)
  })

  test('retry-after calculation and boundary reset are correct', async () => {
    const app = createTestApp(10_000, 2)
    const ip = '203.0.113.11'

    await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
    })

    fakeNow = 1_000
    await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
    })

    fakeNow = 1_001
    const blocked = await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
    })

    assert.equal(blocked.status, 429)
    assert.equal(blocked.headers.get('retry-after'), '9')

    fakeNow = 10_000
    const allowedAfterWindow = await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
    })

    assert.equal(allowedAfterWindow.status, 200)
  })

  test('rate limits are isolated per key', async () => {
    const app = createTestApp()

    for (let i = 0; i < 5; i++) {
      const res = await app.request('http://localhost/shorten', {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.21' },
      })
      assert.equal(res.status, 200)
    }

    const blocked = await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.21' },
    })
    assert.equal(blocked.status, 429)

    const otherKey = await app.request('http://localhost/shorten', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.22' },
    })
    assert.equal(otherKey.status, 200)
  })

  test('validates limiter options via schema', () => {
    assert.throws(() => createSlidingWindowRateLimiter({ windowMs: 0, max: 5 }))
    assert.throws(() =>
      createSlidingWindowRateLimiter({ windowMs: 60_000, max: -1 }),
    )
  })
})
