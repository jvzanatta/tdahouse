import { get } from './api';
import type { HistoryPage } from '@shared/history';

export async function fetchHistoryPage(
  cursor?: string,
  limit?: number,
): Promise<HistoryPage> {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);
  if (limit !== undefined) params.set('limit', String(limit));
  const query = params.toString();
  return get<HistoryPage>(`/completions/history${query ? `?${query}` : ''}`);
}
