import { UrlCreator } from '../../features/url-creator/ui/UrlCreator.tsx'

export function CreatorPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-start px-4 py-12 sm:items-center">
      <section className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">URL Shortener</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a short link. Rate limit is 5 requests per minute.
        </p>
        <div className="mt-6">
          <UrlCreator />
        </div>
      </section>
    </main>
  )
}
