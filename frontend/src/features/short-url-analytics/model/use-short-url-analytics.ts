import { useQuery } from '@tanstack/react-query'
import { getShortUrlAnalytics } from '../api/get-short-url-analytics.ts'

export const useShortUrlAnalytics = (alias: string | null) => {
  return useQuery({
    queryKey: ['short-url-analytics', alias],
    queryFn: () => getShortUrlAnalytics(alias as string),
    enabled: Boolean(alias),
    networkMode: 'always'
  })
}
