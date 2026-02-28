import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useCreateShortUrl } from '../model/use-create-short-url.ts'
import { useRateLimitCountdown } from '../model/use-rate-limit-countdown.ts'

export function UrlCreator() {
  const [url, setUrl] = useState('')
  const [cooldownSeed, setCooldownSeed] = useState<number | null>(null)
  const createShortUrlMutation = useCreateShortUrl()
  const { isActive, remainingSeconds } = useRateLimitCountdown(cooldownSeed)

  useEffect(() => {
    if (createShortUrlMutation.error?.type === 'rate_limit') {
      setCooldownSeed(createShortUrlMutation.error.retryAfterSeconds)
      return
    }

    if (createShortUrlMutation.isSuccess) {
      setCooldownSeed(null)
    }
  }, [createShortUrlMutation.error, createShortUrlMutation.isSuccess])

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isActive || !url.trim()) return
    createShortUrlMutation.mutate(url.trim())
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-3">
        <label htmlFor="url-input" className="block text-sm font-medium">
          URL
        </label>
        <input
          id="url-input"
          name="url"
          type="url"
          placeholder="https://example.com/very/long/path"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          disabled={createShortUrlMutation.isPending || isActive}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          required
        />
        <button
          type="submit"
          disabled={createShortUrlMutation.isPending || isActive || !url.trim()}
          className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          {createShortUrlMutation.isPending ? 'Shortening...' : 'Shorten URL'}
        </button>
      </form>

      {isActive ? (
        <p className="rounded-md border border-yellow-300 bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
          Too many requests. Try again in {remainingSeconds}s.
        </p>
      ) : null}

      {createShortUrlMutation.error?.type === 'api' ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200">
          {createShortUrlMutation.error.message}
        </p>
      ) : null}

      {createShortUrlMutation.data ? (
        <div className="rounded-md border border-border bg-secondary/50 px-3 py-3 text-sm">
          <p className="font-medium">Short URL created</p>
          <a
            href={createShortUrlMutation.data.shortUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-primary underline-offset-2 hover:underline"
          >
            {createShortUrlMutation.data.shortUrl}
          </a>
        </div>
      ) : null}
    </div>
  )
}
