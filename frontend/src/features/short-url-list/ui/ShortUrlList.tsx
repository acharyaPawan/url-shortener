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
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const root = containerRef.current
    const sentinel = sentinelRef.current
    if (!root || !sentinel || !hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onReachEnd()
        }
      },
      {
        root,
        rootMargin: '120px 0px',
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
    <div
      ref={containerRef}
      className="h-72 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden space-y-2 pr-1 lg:h-full"
    >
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
        <div className="flex items-center gap-2 px-1 py-2 text-xs text-muted-foreground">
          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-border border-t-primary" />
          <span>Loading more URLs...</span>
        </div>
      ) : null}
      {!hasNextPage && items.length > 0 ? (
        <p className="px-1 py-2 text-xs text-muted-foreground">You’ve reached the end.</p>
      ) : null}
    </div>
  )
}
