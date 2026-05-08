import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '../../constants/theme';
import { ChoreRow } from './chore-row';
import { patch } from '../../services/api';
import { useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/use-auth';
import type { ChoreWithCompletion, SortPreference } from '@shared/chore';
import type { UpdatePreferencesDto, UserProfile } from '@shared/user';

interface Props {
  chores: ChoreWithCompletion[];
  date: string;
  isError: boolean;
}

export function ChoreList({ chores, date, isError }: Props) {
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();

  const toggleSort = async () => {
    if (!user) return;
    const next: SortPreference =
      user.sortPreference === 'CREATION_ORDER' ? 'ALPHABETICAL' : 'CREATION_ORDER';
    const dto: UpdatePreferencesDto = { sortPreference: next };
    await patch<UserProfile>('/users/me', dto);
    queryClient.setQueryData<UserProfile>(['currentUser'], { ...user, sortPreference: next });
    queryClient.invalidateQueries({ queryKey: ['chores', date] });
  };

  return (
    <View style={styles.container}>
      {isError && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>Network error — showing cached data</Text>
        </View>
      )}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chores</Text>
        <TouchableOpacity onPress={toggleSort} style={styles.sortBtn}>
          <Text style={styles.sortBtnText}>
            {user?.sortPreference === 'ALPHABETICAL' ? 'A–Z' : 'Added'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={chores}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChoreRow chore={item} date={date} />}
        contentContainerStyle={chores.length === 0 && styles.emptyContainer}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No chores for this day 🎉</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  errorBanner: {
    backgroundColor: Colors.coral,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    marginHorizontal: Spacing.sm,
    marginTop: Spacing.xs,
    borderRadius: Radius.sm,
  },
  errorText: {
    color: Colors.textLight,
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  headerTitle: {
    fontSize: FontSize.h2,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
  },
  sortBtn: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.primaryBG,
    borderRadius: Radius.round,
  },
  sortBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
  },
  emptyContainer: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: FontSize.body, color: Colors.textMid },
});
