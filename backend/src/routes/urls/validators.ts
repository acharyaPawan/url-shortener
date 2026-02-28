import type { CreateShortUrlRequest, ListShortUrlsQuery } from '@url-shortener/contracts'
import { validator } from 'hono/validator'
import { z } from 'zod'
import { jsonError } from '../../lib/http-errors.js'

const formatIssues = (issues: z.ZodIssue[]): string => {
  return issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'request'
      return `${path}: ${issue.message}`
    })
    .join('; ')
}

const createShortUrlBodySchema: z.ZodType<CreateShortUrlRequest> = z
  .object({
    url: z.url().min(1),
  })
  .strict()

export const createShortUrlBodyValidator = validator('json', (value, c) => {
  const bodyResult = createShortUrlBodySchema.safeParse(value)

  if (!bodyResult.success) {
    const details = formatIssues(bodyResult.error.issues)
    return c.json(
      jsonError(
        'INVALID_URL',
        `Invalid request body. Provide a full URL in "url" (example: https://example.com/path). ${details}`,
      ),
      400,
    )
  }

  return bodyResult.data
})

const listShortUrlsQuerySchema: z.ZodType<ListShortUrlsQuery> = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })
  .strict()

export const listShortUrlsQueryValidator = validator('query', (value, c) => {
  const parsed = listShortUrlsQuerySchema.safeParse(value)

  if (!parsed.success) {
    const details = formatIssues(parsed.error.issues)
    return c.json(
      jsonError(
        'INVALID_PAGINATION',
        `Invalid pagination. "limit" must be an integer between 1 and 100, and "offset" must be an integer >= 0. ${details}`,
      ),
      400,
    )
  }

  return {
    limit: parsed.data.limit ?? 50,
    offset: parsed.data.offset ?? 0,
  }
})

const aliasParamSchema = z
  .object({
    alias: z.string().regex(/^[A-Za-z0-9]{6}$/),
  })
  .strict()

export const aliasParamValidator = validator('param', (value, c) => {
  const parsed = aliasParamSchema.safeParse(value)

  if (!parsed.success) {
    return c.json(
      jsonError('ALIAS_NOT_FOUND', 'Invalid alias format. Alias must be exactly 6 alphanumeric characters (example: Ab12Cd).'),
      404,
    )
  }

  return parsed.data
})
