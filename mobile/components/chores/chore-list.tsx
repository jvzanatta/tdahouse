import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '../../constants/theme';
import { ChoreRow } from './chore-row';
import { GroupSection } from './group-section';
import { PersonalHeader } from './group-header';
import { patch } from '../../services/api';
import { useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/use-auth';
import { useGroups } from '../../hooks/use-groups';
import type { ChoreWithCompletion, SortPreference } from '@shared/chore';
import type { UpdatePreferencesDto, UserProfile } from '@shared/user';

interface Props {
  chores: ChoreWithCompletion[];
  date: string;
  isError: boolean;
}

export function ChoreList({ chores, date, isError }: Props) {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const { data: groups = [] } = useGroups();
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

  const personalChores = chores.filter((c) => c.groupId === null);

  return (
    <View style={styles.container}>
      {isError && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>Network error — showing cached data</Text>
        </View>
      )}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chores</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => router.push('/group/create')}
            style={[styles.actionBtn, styles.newGroupBtn]}
          >
            <Text style={styles.newGroupBtnText}>+ Group</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleSort} style={styles.actionBtn}>
            <Text style={styles.sortBtnText}>
              {user?.sortPreference === 'ALPHABETICAL' ? 'A–Z' : 'Added'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Personal section — always pinned at top */}
        <View style={styles.sectionWrapper}>
          <PersonalHeader choreCount={personalChores.length} />
          {personalChores.map((chore) => (
            <ChoreRow key={chore.id} chore={chore} date={date} />
          ))}
          {personalChores.length === 0 && groups.length === 0 && (
            <View style={styles.emptyHint}>
              <Text style={styles.emptyHintText}>
                No personal chores today. Tap "+ Group" to organize your chores.
              </Text>
            </View>
          )}
        </View>

        {/* Named group sections */}
        {groups.map((group) => {
          const groupChores = chores.filter((c) => c.groupId === group.id);
          return (
            <GroupSection
              key={group.id}
              group={group}
              chores={groupChores}
              date={date}
            />
          );
        })}
      </ScrollView>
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
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.primaryBG,
    borderRadius: Radius.round,
  },
  newGroupBtn: {
    backgroundColor: Colors.primary,
  },
  newGroupBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textLight,
  },
  sortBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
  },
  sectionWrapper: {
    marginBottom: Spacing.xs,
  },
  emptyHint: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  emptyHintText: {
    fontSize: FontSize.sm,
    color: Colors.textMid,
    textAlign: 'center',
  },
});
