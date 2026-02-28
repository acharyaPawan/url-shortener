import { useInfiniteQuery } from '@tanstack/react-query'
import { listShortUrls } from '../api/list-short-urls.ts'

export const shortUrlListQueryKey = ['short-url-list'] as const
const SHORT_URLS_PAGE_SIZE = 10

export const useShortUrlList = () => {
  return useInfiniteQuery({
    queryKey: shortUrlListQueryKey,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      listShortUrls({
        limit: SHORT_URLS_PAGE_SIZE,
        offset: pageParam,
      }),
    getNextPageParam: (lastPage, pages) => {
      const loadedCount = pages.reduce(
        (total, page) => total + page.items.length,
        0,
      )

      if (loadedCount >= lastPage.pagination.total) {
        return undefined
      }

      return loadedCount
    },
  })
}
