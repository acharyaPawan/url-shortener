import type { ListShortUrlsItem } from '@url-shortener/contracts'

type ShortUrlListProps = {
  items: ListShortUrlsItem[]
  selectedAlias: string | null
  onSelect: (alias: string) => void
}

export function ShortUrlList({ items, selectedAlias, onSelect }: ShortUrlListProps) {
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
    </div>
  )
}
