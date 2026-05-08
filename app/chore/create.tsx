import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Colors, FontSize, FontWeight, Radius, Shadows, Spacing, TouchTarget,
} from '../../constants/theme';
import { useCreateChore } from '../../hooks/use-chores';
import type { Weekday } from '@shared/chore';

const WEEKDAYS: { key: Weekday; label: string }[] = [
  { key: 'MONDAY', label: 'Mon' },
  { key: 'TUESDAY', label: 'Tue' },
  { key: 'WEDNESDAY', label: 'Wed' },
  { key: 'THURSDAY', label: 'Thu' },
  { key: 'FRIDAY', label: 'Fri' },
  { key: 'SATURDAY', label: 'Sat' },
  { key: 'SUNDAY', label: 'Sun' },
];

export default function CreateChoreScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [selectedDays, setSelectedDays] = useState<Weekday[]>([]);
  const [nameError, setNameError] = useState('');
  const [daysError, setDaysError] = useState('');
  const { mutate: createChore, isPending } = useCreateChore();

  const toggleDay = (day: Weekday) => {
    setDaysError('');
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSave = () => {
    let valid = true;
    if (!name.trim()) {
      setNameError('Chore name is required');
      valid = false;
    } else {
      setNameError('');
    }
    if (selectedDays.length === 0) {
      setDaysError('Select at least one day');
      valid = false;
    } else {
      setDaysError('');
    }
    if (!valid) return;

    createChore(
      { name: name.trim(), recurringDays: selectedDays },
      { onSuccess: () => router.back() },
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Chore name</Text>
      <TextInput
        style={[styles.input, nameError ? styles.inputError : null]}
        placeholder="e.g. Laundry"
        placeholderTextColor={Colors.textMid}
        value={name}
        onChangeText={(t) => { setName(t); setNameError(''); }}
        maxLength={100}
      />
      <View style={styles.charRow}>
        {nameError ? (
          <Text style={styles.error}>{nameError}</Text>
        ) : (
          <View />
        )}
        <Text style={styles.charCount}>{name.length}/100</Text>
      </View>

      <Text style={styles.label}>Recurring days</Text>
      <View style={styles.daysGrid}>
        {WEEKDAYS.map(({ key, label }) => {
          const selected = selectedDays.includes(key);
          return (
            <TouchableOpacity
              key={key}
              style={[styles.dayBtn, selected && styles.dayBtnSelected]}
              onPress={() => toggleDay(key)}
            >
              <Text style={[styles.dayLabel, selected && styles.dayLabelSelected]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {daysError ? <Text style={styles.error}>{daysError}</Text> : null}

      <TouchableOpacity
        style={[styles.saveBtn, isPending && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={isPending}
      >
        {isPending ? (
          <ActivityIndicator color={Colors.textDark} />
        ) : (
          <Text style={styles.saveBtnText}>Save Chore</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surfaceBase },
  content: { padding: Spacing.sm, gap: Spacing.xs },
  label: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    fontSize: FontSize.body,
    color: Colors.textDark,
    minHeight: TouchTarget.minHeight,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...Shadows.sm,
  },
  inputError: { borderColor: Colors.error },
  charRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.xs },
  charCount: { fontSize: FontSize.xs, color: Colors.textMid },
  error: { fontSize: FontSize.sm, color: Colors.error, marginBottom: Spacing.xs },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  dayBtn: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    minWidth: 56,
    alignItems: 'center',
    ...Shadows.sm,
  },
  dayBtnSelected: {
    backgroundColor: Colors.primary,
    ...Shadows.tealGlow,
  },
  dayLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.textDark },
  dayLabelSelected: { color: Colors.textLight },
  saveBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.round,
    minHeight: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
    ...Shadows.accentGlow,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.textDark },
});
