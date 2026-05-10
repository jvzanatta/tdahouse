import { useState } from 'react';
import { StyleSheet, TouchableOpacity, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontWeight, Radius, Shadows, Spacing, TouchTarget } from '../../constants/theme';
import { DayNavigator } from '../../components/chores/day-navigator';
import { ChoreList } from '../../components/chores/chore-list';
import { SkeletonRow } from '../../components/chores/skeleton-row';
import { useChoresForDate } from '../../hooks/use-chores';
import { useAlarmScheduler } from '../../hooks/use-alarm-scheduler';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function HomeScreen() {
  const router = useRouter();
  const [date, setDate] = useState(todayStr());
  const { data: chores = [], isError, isLoading } = useChoresForDate(date);
  useAlarmScheduler(chores);

  return (
    <View style={styles.container}>
      <DayNavigator onDateChange={setDate} />
      {isLoading ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
        </View>
      ) : (
        <ChoreList chores={chores} date={date} isError={isError} />
      )}

      {/* Add Chore FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/chore/create')}
        accessibilityLabel="Add new chore"
      >
        <Text style={styles.fabText}>+ Add Chore</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceBase,
    paddingTop: Spacing.xl,
  },
  skeletons: { paddingTop: Spacing.xs },
  fab: {
    position: 'absolute',
    bottom: Spacing.xl,
    alignSelf: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.round,
    minHeight: TouchTarget.minHeight,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.accentGlow,
  },
  fabText: {
    color: Colors.textDark,
    fontWeight: FontWeight.bold,
    fontSize: 16,
  },
});
