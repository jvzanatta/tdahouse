import { Text, View, StyleSheet } from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Shadows, Spacing } from '@/constants/theme';
import type { HistoryEntry } from '@shared/history';

interface Props {
  item: HistoryEntry;
}

function formatTime(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export function HistoryItem({ item }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.choreName}>{item.choreName}</Text>
      <Text style={styles.meta}>
        {item.completedBy} · {formatTime(item.createdAt)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginHorizontal: Spacing.sm,
    marginVertical: Spacing.xs / 2,
    ...Shadows.sm,
  },
  choreName: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
    marginBottom: 4,
  },
  meta: {
    fontSize: FontSize.sm,
    color: Colors.textMid,
  },
});
