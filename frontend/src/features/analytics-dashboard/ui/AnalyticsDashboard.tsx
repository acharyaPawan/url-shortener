import { useMemo, useState } from 'react'
import { ShortUrlList } from '../../short-url-list/ui/ShortUrlList.tsx'
import { useShortUrlList } from '../../short-url-list/model/use-short-url-list.ts'
import { useShortUrlAnalytics } from '../../short-url-analytics/model/use-short-url-analytics.ts'
import { ShortUrlAnalyticsChart } from '../../short-url-analytics/ui/ShortUrlAnalyticsChart.tsx'

export function AnalyticsDashboard() {
  const [selectedAlias, setSelectedAlias] = useState<string | null>(null)
  const shortUrlListQuery = useShortUrlList()
  const items = useMemo(
    () => shortUrlListQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [shortUrlListQuery.data?.pages],
  )
  const effectiveSelectedAlias = useMemo(() => {
    if (items.length === 0) return null
    if (selectedAlias && items.some((item) => item.alias === selectedAlias)) {
      return selectedAlias
    }
    return items[0].alias
  }, [items, selectedAlias])

  const selectedItem = useMemo(
    () => items.find((item) => item.alias === effectiveSelectedAlias) ?? null,
    [items, effectiveSelectedAlias],
  )
  const showEmptyState =
    !shortUrlListQuery.isLoading && !shortUrlListQuery.isError && items.length === 0

  const analyticsQuery = useShortUrlAnalytics(effectiveSelectedAlias)
  const isRefreshing =
    shortUrlListQuery.isRefetching || analyticsQuery.isRefetching

  return (
    <section className="flex h-full min-h-0 w-full flex-col rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Analytics Dashboard</h2>
        <button
          type="button"
          onClick={() => {
            void shortUrlListQuery.refetch()
            if (effectiveSelectedAlias) {
              void analyticsQuery.refetch()
            }
          }}
          disabled={isRefreshing}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-secondary/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {showEmptyState ? (
        <div className="mt-5 flex flex-1 min-h-0 items-center">
          <div className="w-full rounded-xl border border-dashed border-border/90 bg-background/70 p-6 sm:p-8">
            <p className="text-lg font-semibold tracking-tight">No analytics yet</p>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Create your first short URL from the creator above. It will appear here automatically, and this
              dashboard will start showing 7-day click trends as visits come in.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid min-h-0 flex-1 gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div className="order-2 min-h-0 min-w-0 lg:order-1">
            <h3 className="mb-2 text-sm font-semibold">Shortened URLs</h3>
            {shortUrlListQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading URLs...</p>
            ) : null}
            {shortUrlListQuery.isError ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200">
                Failed to load shortened URLs.
              </p>
            ) : null}
            {!shortUrlListQuery.isLoading && !shortUrlListQuery.isError ? (
              <ShortUrlList
                items={items}
                selectedAlias={effectiveSelectedAlias}
                onSelect={setSelectedAlias}
                hasNextPage={Boolean(shortUrlListQuery.hasNextPage)}
                isFetchingNextPage={shortUrlListQuery.isFetchingNextPage}
                onReachEnd={() => {
                  if (!shortUrlListQuery.hasNextPage || shortUrlListQuery.isFetchingNextPage) {
                    return
                  }
                  void shortUrlListQuery.fetchNextPage()
                }}
              />
            ) : null}
          </div>

          <div className="order-1 min-h-0 min-w-0 overflow-hidden lg:order-2">
            <h3 className="mb-2 text-sm font-semibold">7-Day Click Trend</h3>
            {selectedItem ? (
              <a
                href={selectedItem.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="mb-3 block truncate text-sm text-primary underline-offset-2 hover:underline"
              >
                {selectedItem.shortUrl}
              </a>
            ) : (
              <p className="mb-3 text-sm text-muted-foreground">Select a shortened URL.</p>
            )}

            {analyticsQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading chart...</p> : null}
            {analyticsQuery.isError ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200">
                Failed to load analytics.
              </p>
            ) : null}
            {analyticsQuery.data ? <ShortUrlAnalyticsChart analytics={analyticsQuery.data} /> : null}
          </div>
        </div>
      )}
    </section>
  )
}
