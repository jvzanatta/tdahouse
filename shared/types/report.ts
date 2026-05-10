export type ChoreStatus = 'completed' | 'missed';

export interface HistoryReportRow {
  date: string;
  choreName: string;
  status: ChoreStatus;
  group: string;
}
