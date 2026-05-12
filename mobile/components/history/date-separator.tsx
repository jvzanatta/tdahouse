import { Text, View, StyleSheet } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing } from '@/constants/theme';

interface Props {
  date: string; // YYYY-MM-DD
}

function formatLabel(dateStr: string): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const toDateStr = (d: Date) => d.toISOString().slice(0, 10);

  if (dateStr === toDateStr(today)) return 'Today';
  if (dateStr === toDateStr(yesterday)) return 'Yesterday';

  // Parse as local date to avoid timezone shifts
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function DateSeparator({ date }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{formatLabel(date)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surfaceBase,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs / 2,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textMid,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
