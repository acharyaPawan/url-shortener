import { UrlCreator } from '../../features/url-creator/ui/UrlCreator.tsx'
import { AnalyticsDashboard } from '../../features/analytics-dashboard/ui/AnalyticsDashboard.tsx'

export function CreatorPage() {
  return (
    <main className="mx-auto flex h-screen w-full max-w-6xl flex-col gap-4 overflow-hidden px-4 py-4 sm:gap-6 sm:py-6">
      <section className="shrink-0 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">URL Shortener</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a short link. Rate limit is 5 requests per minute.
        </p>
        <div className="mt-6">
          <UrlCreator />
        </div>
      </section>

      <div className="min-h-0 flex-1">
        <AnalyticsDashboard />
      </div>
    </main>
  )
}
