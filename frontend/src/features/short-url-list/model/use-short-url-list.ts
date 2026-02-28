import { useQuery } from '@tanstack/react-query'
import { listShortUrls } from '../api/list-short-urls.ts'

export const shortUrlListQueryKey = ['short-url-list'] as const

export const useShortUrlList = () => {
  return useQuery({
    queryKey: shortUrlListQueryKey,
    queryFn: listShortUrls,
  })
}
