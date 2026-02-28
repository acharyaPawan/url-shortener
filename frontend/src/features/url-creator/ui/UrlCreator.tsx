import { useEffect, useState } from 'react'
import type { SubmitEventHandler } from 'react'
import { useCreateShortUrl } from '../model/use-create-short-url.ts'

export function UrlCreator() {
  const [url, setUrl] = useState('')
  const [cooldownRemainingSeconds, setCooldownRemainingSeconds] = useState(0)
  const createShortUrlMutation = useCreateShortUrl()

  useEffect(() => {
    if (cooldownRemainingSeconds <= 0) return

    const timerId = window.setInterval(() => {
      setCooldownRemainingSeconds((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [cooldownRemainingSeconds])

  const onSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (cooldownRemainingSeconds > 0 || !url.trim()) return

    createShortUrlMutation.mutate(url.trim(), {
      onSuccess: () => {
        setCooldownRemainingSeconds(0)
      },
      onError: (error) => {
        if (error.type === 'rate_limit') {
          setCooldownRemainingSeconds(error.retryAfterSeconds)
        }
      },
    })
  }

  const isCooldownActive = cooldownRemainingSeconds > 0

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
          disabled={createShortUrlMutation.isPending || isCooldownActive}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          required
        />
        <button
          type="submit"
          disabled={createShortUrlMutation.isPending || isCooldownActive || !url.trim()}
          className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          {createShortUrlMutation.isPending ? 'Shortening...' : 'Shorten URL'}
        </button>
      </form>

      {isCooldownActive ? (
        <p className="rounded-md border border-yellow-300 bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
          Too many requests. Try again in {cooldownRemainingSeconds}s.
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
