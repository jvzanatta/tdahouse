import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, FontSize, FontWeight, Radius, Shadows, Spacing, TouchTarget } from '../../constants/theme';
import { useToggleCompletion, useDeleteChore } from '../../hooks/use-chores';
import { alarmScheduler } from '../../services/alarm-scheduler';
import type { ChoreWithCompletion } from '@shared/chore';

interface Props {
  chore: ChoreWithCompletion;
  date: string;
}

export function ChoreRow({ chore, date }: Props) {
  const router = useRouter();
  const toggle = useToggleCompletion(chore.id, date);
  const deleteChore = useDeleteChore();

  const handleLongPress = () => {
    Alert.alert(chore.name, undefined, [
      {
        text: 'Edit',
        onPress: () => router.push(`/chore/${chore.id}/edit`),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Alert.alert('Delete Chore', `Delete "${chore.name}"? This cannot be undone.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteChore.mutate(chore.id) },
          ]);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <TouchableOpacity
      style={styles.row}
      onLongPress={handleLongPress}
      activeOpacity={0.85}
      accessibilityLabel={chore.name}
    >
      {/* Left accent bar */}
      <View style={[styles.accent, chore.completedOnDate && styles.accentDone]} />

      {/* Checkbox */}
      <TouchableOpacity
        style={[styles.checkbox, chore.completedOnDate && styles.checkboxDone]}
        onPress={() => {
          if (!chore.completedOnDate && chore.alarmTime) {
            void alarmScheduler.cancelAlarmForDate(chore.id, date);
          }
          toggle.mutate({ completed: !chore.completedOnDate });
        }}
        accessibilityLabel={chore.completedOnDate ? 'Mark undone' : 'Mark done'}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        {chore.completedOnDate && <Text style={styles.checkmark}>✓</Text>}
      </TouchableOpacity>

      {/* Name */}
      <Text
        style={[styles.name, chore.completedOnDate && styles.nameDone]}
        numberOfLines={2}
      >
        {chore.name}
      </Text>

      {/* Alarm indicator */}
      {chore.alarmTime && !chore.completedOnDate && (
        <Ionicons
          name="alarm-outline"
          size={16}
          color={Colors.textMid}
          style={styles.alarmIcon}
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.sm,
    marginVertical: Spacing.xs / 2,
    minHeight: TouchTarget.minHeight,
    overflow: 'hidden',
    ...Shadows.card,
  },
  accent: {
    width: 6,
    alignSelf: 'stretch',
    backgroundColor: Colors.primaryLight,
  },
  accentDone: {
    backgroundColor: Colors.success,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.primary,
    marginHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: Colors.textLight,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  name: {
    flex: 1,
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.textDark,
    paddingRight: Spacing.sm,
  },
  nameDone: {
    textDecorationLine: 'line-through',
    color: Colors.textMid,
  },
  alarmIcon: {
    marginRight: Spacing.sm,
  },
});
