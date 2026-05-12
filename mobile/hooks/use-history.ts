import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';
import { fetchHistoryPage } from '../services/history';
import type { HistoryPage } from '@shared/history';

export function useActivityHistory() {
  return useInfiniteQuery<HistoryPage, Error, InfiniteData<HistoryPage>, string[], string | undefined>({
    queryKey: ['activity-history'],
    queryFn: ({ pageParam }) => fetchHistoryPage(pageParam),
    getNextPageParam: (lastPage: HistoryPage) => lastPage.nextCursor ?? undefined,
    initialPageParam: undefined,
  });
}
