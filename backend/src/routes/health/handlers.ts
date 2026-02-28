import type { Context } from 'hono'

export const getHealthHandler = (c: Context) => {
  return c.json({
    status: 'ok',
    service: 'url-shortener-backend',
  })
}
