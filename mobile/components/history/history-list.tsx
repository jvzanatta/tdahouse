import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { HistoryPage, HistoryEntry } from '@shared/history';
import { DateSeparator } from './date-separator';
import { HistoryItem } from './history-item';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type ListRow =
  | { type: 'separator'; date: string; key: string }
  | { type: 'item'; entry: HistoryEntry; key: string };

function buildRows(pages: HistoryPage[]): ListRow[] {
  const rows: ListRow[] = [];
  let lastDate: string | null = null;

  for (const page of pages) {
    for (const entry of page.items) {
      if (entry.date !== lastDate) {
        rows.push({ type: 'separator', date: entry.date, key: `sep-${entry.date}` });
        lastDate = entry.date;
      }
      rows.push({ type: 'item', entry, key: entry.id });
    }
  }
  return rows;
}

interface Props {
  pages: HistoryPage[];
  onEndReached: () => void;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  isLoading: boolean;
  isError?: boolean;
}

export function HistoryList({
  pages,
  onEndReached,
  isFetchingNextPage,
  hasNextPage,
  isLoading,
  isError,
}: Props) {
  if (isLoading && pages.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  const rows = buildRows(pages);

  if (rows.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>No activity yet</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      renderItem={({ item: row }) =>
        row.type === 'separator' ? (
          <DateSeparator date={row.date} />
        ) : (
          <HistoryItem item={row.entry} />
        )
      }
      onEndReached={hasNextPage && !isFetchingNextPage ? onEndReached : undefined}
      onEndReachedThreshold={0.3}
      contentContainerStyle={styles.list}
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={styles.footer}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : isError ? (
          <TouchableOpacity style={styles.footer} onPress={onEndReached}>
            <Text style={styles.errorText}>Could not load more — tap to retry</Text>
          </TouchableOpacity>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: FontSize.body,
    color: Colors.textMid,
  },
  list: {
    paddingBottom: Spacing.xl,
  },
  footer: {
    padding: Spacing.sm,
    alignItems: 'center',
  },
  errorText: {
    fontSize: FontSize.sm,
    color: Colors.textMid,
  },
});
