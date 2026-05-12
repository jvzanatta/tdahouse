export interface HistoryEntry {
  id: string;
  choreName: string;
  completedBy: string;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO 8601
}

export interface HistoryPage {
  items: HistoryEntry[];
  nextCursor: string | null;
}

export interface HistoryQueryDto {
  cursor?: string;
  limit?: number;
}
