import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Spacing, TouchTarget } from '../../constants/theme';

interface Props {
  onDateChange: (date: string) => void;
}

function todayStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function formatDisplay(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

const MAX_FORWARD_DAYS = 14;

export function DayNavigator({ onDateChange }: Props) {
  const today = useRef(todayStr());
  const [currentDate, setCurrentDate] = useState(todayStr());

  const updateDate = useCallback(
    (date: string) => {
      setCurrentDate(date);
      onDateChange(date);
    },
    [onDateChange],
  );

  // Re-anchor "today" when app comes back to foreground (handles midnight crossings)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        const newToday = todayStr();
        if (newToday !== today.current) {
          today.current = newToday;
          updateDate(newToday);
        }
      }
    });
    return () => sub.remove();
  }, [updateDate]);

  const daysDiff = Math.round(
    (new Date(currentDate + 'T00:00:00').getTime() -
      new Date(today.current + 'T00:00:00').getTime()) /
      86400000,
  );
  const isAtMaxForward = daysDiff >= MAX_FORWARD_DAYS;
  const isToday = daysDiff === 0;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.arrow}
        onPress={() => updateDate(addDays(currentDate, -1))}
        accessibilityLabel="Previous day"
      >
        <Text style={styles.arrowText}>{'‹'}</Text>
      </TouchableOpacity>

      <View style={styles.center}>
        <Text style={styles.dateText}>{formatDisplay(currentDate)}</Text>
        {isToday && <Text style={styles.todayBadge}>Today</Text>}
      </View>

      <TouchableOpacity
        style={[styles.arrow, isAtMaxForward && styles.arrowDisabled]}
        onPress={() => !isAtMaxForward && updateDate(addDays(currentDate, 1))}
        disabled={isAtMaxForward}
        accessibilityLabel="Next day"
      >
        <Text style={[styles.arrowText, isAtMaxForward && styles.arrowTextDisabled]}>{'›'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.sm,
    marginHorizontal: Spacing.sm,
    marginTop: Spacing.sm,
    minHeight: TouchTarget.minHeight,
  },
  arrow: {
    padding: Spacing.sm,
    minWidth: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowDisabled: {
    opacity: 0.3,
  },
  arrowText: {
    fontSize: FontSize.h1,
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  arrowTextDisabled: {
    color: Colors.textMid,
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  dateText: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
  },
  todayBadge: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },
});
