import { Hono } from 'hono'
import { createSlidingWindowRateLimiter } from '../../lib/sliding-window-rate-limiter.js'
import {
  createShortUrlHandler,
  getShortUrlAnalyticsHandler,
  listShortUrlsHandler,
  redirectShortUrlHandler,
} from './handlers.js'
import {
  aliasParamValidator,
  createShortUrlBodyValidator,
  listShortUrlsQueryValidator,
} from './validators.js'

export const urlRoutes = new Hono()

const createShortUrlRateLimiter = createSlidingWindowRateLimiter({
  windowMs: 60_000,
  max: 5,
})

urlRoutes.post(
  '/shorten',
  createShortUrlRateLimiter,
  createShortUrlBodyValidator,
  createShortUrlHandler,
)

urlRoutes.get('/urls', listShortUrlsQueryValidator, listShortUrlsHandler)
urlRoutes.get('/:alias', aliasParamValidator, redirectShortUrlHandler)
urlRoutes.get('/urls/:alias/analytics', aliasParamValidator, getShortUrlAnalyticsHandler)
