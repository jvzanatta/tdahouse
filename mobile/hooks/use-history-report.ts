import { useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { get } from '../services/api';
import type { HistoryReportRow } from '@shared/report';

function escapeCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildCsv(rows: HistoryReportRow[]): string {
  const header = 'Date,Chore,Status,Group';
  const body = rows
    .map((r) => [r.date, r.choreName, r.status, r.group].map(escapeCell).join(','))
    .join('\n');
  return `${header}\n${body}`;
}

export function useHistoryReport() {
  const [isGenerating, setIsGenerating] = useState(false);

  async function downloadReport(): Promise<boolean> {
    setIsGenerating(true);
    try {
      const rows = await get<HistoryReportRow[]>('/reports/history');
      if (rows.length === 0) return false;

      const csv = buildCsv(rows);
      const uri = (FileSystem.cacheDirectory ?? '') + 'chore-history.csv';
      await FileSystem.writeAsStringAsync(uri, csv, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      await Sharing.shareAsync(uri, {
        mimeType: 'text/csv',
        dialogTitle: 'Save chore history',
      });
      return true;
    } finally {
      setIsGenerating(false);
    }
  }

  return { downloadReport, isGenerating };
}
