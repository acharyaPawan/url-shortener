import { useEffect, useRef } from 'react'
import type { ListShortUrlsItem } from '@url-shortener/contracts'

type ShortUrlListProps = {
  items: ListShortUrlsItem[]
  selectedAlias: string | null
  onSelect: (alias: string) => void
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onReachEnd: () => void
}

export function ShortUrlList({
  items,
  selectedAlias,
  onSelect,
  hasNextPage,
  isFetchingNextPage,
  onReachEnd,
}: ShortUrlListProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onReachEnd()
        }
      },
      {
        root: null,
        rootMargin: '200px 0px',
        threshold: 0,
      },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, onReachEnd])

  if (items.length === 0) {
    return (
      <p className="rounded-md border border-border bg-secondary/40 px-3 py-3 text-sm text-muted-foreground">
        No shortened URLs yet. Create one to see analytics.
      </p>
    )
  }

  return (
    <div className="min-w-0 overflow-hidden space-y-2">
      {items.map((item) => {
        const isSelected = selectedAlias === item.alias
        return (
          <button
            key={item.alias}
            type="button"
            onClick={() => onSelect(item.alias)}
            className={`block w-full min-w-0 box-border rounded-md border px-3 py-2 text-left text-sm transition ${
              isSelected
                ? 'border-primary bg-primary/10'
                : 'border-border bg-background hover:bg-secondary/40'
            }`}
          >
            <p className="truncate font-medium">{item.shortUrl}</p>
            <p className="truncate text-muted-foreground">{item.originalUrl}</p>
            <p className="mt-1 text-xs text-muted-foreground">Total clicks: {item.totalClicks}</p>
          </button>
        )
      })}

      {hasNextPage ? <div ref={sentinelRef} className="h-4 w-full" /> : null}
      {isFetchingNextPage ? (
        <p className="px-1 text-xs text-muted-foreground">Loading more...</p>
      ) : null}
    </div>
  )
}
