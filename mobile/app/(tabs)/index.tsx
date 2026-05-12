import { useState } from 'react';
import { StyleSheet, TouchableOpacity, Text, View, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontWeight, Radius, Shadows, Spacing, TouchTarget } from '../../constants/theme';
import { DayNavigator } from '../../components/chores/day-navigator';
import { ChoreList } from '../../components/chores/chore-list';
import { SkeletonRow } from '../../components/chores/skeleton-row';
import { useChoresForDate } from '../../hooks/use-chores';
import { useAlarmScheduler } from '../../hooks/use-alarm-scheduler';
import { useHistoryReport } from '../../hooks/use-history-report';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function HomeScreen() {
  const router = useRouter();
  const [date, setDate] = useState(todayStr());
  const { data: chores = [], isError, isLoading } = useChoresForDate(date);
  useAlarmScheduler(chores);
  const { downloadReport, isGenerating } = useHistoryReport();

  async function handleHistoryPress() {
    try {
      const hasData = await downloadReport();
      if (!hasData) {
        Alert.alert('No history', 'You have no recorded chore history in the last 6 months.');
      }
    } catch {
      Alert.alert('Error', 'Could not generate the report. Please try again.');
    }
  }

  return (
    <View style={styles.container}>
      <DayNavigator onDateChange={setDate} />

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => router.push('/profile')}
        accessibilityLabel="Open profile"
      >
        <Ionicons name="person-circle-outline" size={28} color={Colors.textMid} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.historyButton, isGenerating && styles.historyButtonDisabled]}
        onPress={handleHistoryPress}
        disabled={isGenerating}
        accessibilityLabel="Download chore history report"
      >
        {isGenerating ? (
          <ActivityIndicator size="small" color={Colors.textMid} />
        ) : (
          <Ionicons name="time-outline" size={24} color={Colors.textMid} />
        )}
      </TouchableOpacity>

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
  profileButton: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    width: 44,
    height: 44,
    borderRadius: Radius.round,
    backgroundColor: Colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...Shadows.sm,
  },
  historyButton: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 44,
    height: 44,
    borderRadius: Radius.round,
    backgroundColor: Colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...Shadows.sm,
  },
  historyButtonDisabled: {
    opacity: 0.5,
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
