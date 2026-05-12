import { View, Text, StyleSheet } from 'react-native';
import { useActivityHistory } from '@/hooks/use-history';
import { HistoryList } from '@/components/history/history-list';
import { Colors, FontSize, FontWeight, Spacing } from '@/constants/theme';

export default function HistoryScreen() {
  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useActivityHistory();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Activity</Text>
      <HistoryList
        pages={data?.pages ?? []}
        isLoading={isLoading}
        isError={isError}
        hasNextPage={!!hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onEndReached={() => { void fetchNextPage(); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceBase,
    paddingTop: Spacing.xl,
  },
  title: {
    fontSize: FontSize.h2,
    fontWeight: FontWeight.extraBold,
    color: Colors.primaryDark,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
});
