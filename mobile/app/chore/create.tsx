import { useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import {
  Colors, FontSize, FontWeight, Radius, Shadows, Spacing, TouchTarget,
} from '../../constants/theme';
import { useCreateChore } from '../../hooks/use-chores';
import { useGroups } from '../../hooks/use-groups';
import { alarmScheduler } from '../../services/alarm-scheduler';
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

function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export default function CreateChoreScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [selectedDays, setSelectedDays] = useState<Weekday[]>([]);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [nameError, setNameError] = useState('');
  const [daysError, setDaysError] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [alarmEnabled, setAlarmEnabled] = useState(false);
  const [alarmDate, setAlarmDate] = useState<Date>(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d;
  });
  const [permissionDenied, setPermissionDenied] = useState(false);
  const { mutate: createChore, isPending } = useCreateChore();
  const { data: groups = [] } = useGroups();

  const selectedGroupName =
    groupId ? (groups.find((g) => g.id === groupId)?.name ?? 'Personal') : 'Personal';

  const handleAlarmToggle = async (value: boolean) => {
    if (!value) {
      setAlarmEnabled(false);
      setPermissionDenied(false);
      return;
    }
    const granted = await alarmScheduler.requestPermissionIfNeeded();
    if (!granted) {
      setPermissionDenied(true);
      return;
    }
    setPermissionDenied(false);
    setAlarmEnabled(true);
  };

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

    const alarmTime = alarmEnabled && groupId === null ? formatTime(alarmDate) : null;
    createChore(
      { name: name.trim(), recurringDays: selectedDays, groupId, alarmTime },
      {
        onSuccess: (saved) => {
          void alarmScheduler.scheduleAlarmsForChore(saved);
          router.back();
        },
      },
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

      <Text style={styles.label}>Group</Text>
      <TouchableOpacity
        style={styles.pickerBtn}
        onPress={() => setPickerVisible(true)}
      >
        <Text style={styles.pickerBtnText}>{selectedGroupName}</Text>
        <Text style={styles.pickerChevron}>›</Text>
      </TouchableOpacity>

      {groupId === null && (
        <View>
          <View style={styles.alarmRow}>
            <Text style={styles.label}>Alarm</Text>
            <Switch
              value={alarmEnabled}
              onValueChange={(v) => { void handleAlarmToggle(v); }}
              trackColor={{ true: Colors.primary }}
              thumbColor={Colors.textLight}
            />
          </View>
          {permissionDenied && (
            <View style={styles.permissionBanner}>
              <Text style={styles.permissionText}>
                Notification permission is required for alarms.{' '}
              </Text>
              <TouchableOpacity onPress={() => { void Linking.openSettings(); }}>
                <Text style={styles.permissionLink}>Open Settings</Text>
              </TouchableOpacity>
            </View>
          )}
          {alarmEnabled && (
            <DateTimePicker
              value={alarmDate}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_e: DateTimePickerEvent, d?: Date) => { if (d) setAlarmDate(d); }}
            />
          )}
        </View>
      )}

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

      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerVisible(false)}
        >
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Select Group</Text>
            <TouchableOpacity
              style={[styles.groupOption, groupId === null && styles.groupOptionSelected]}
              onPress={() => { setGroupId(null); setPickerVisible(false); setPermissionDenied(false); }}
            >
              <Text style={styles.groupOptionText}>Personal</Text>
            </TouchableOpacity>
            {groups.map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[styles.groupOption, groupId === g.id && styles.groupOptionSelected]}
                onPress={() => { setGroupId(g.id); setAlarmEnabled(false); setPermissionDenied(false); setPickerVisible(false); }}
              >
                <Text style={styles.groupOptionText}>{g.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
  pickerBtn: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    minHeight: TouchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.sm,
  },
  pickerBtnText: { fontSize: FontSize.body, color: Colors.textDark },
  pickerChevron: { fontSize: FontSize.h3, color: Colors.textMid },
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surfaceCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  groupOption: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    marginVertical: 2,
  },
  groupOptionSelected: { backgroundColor: Colors.primaryBG },
  groupOptionText: { fontSize: FontSize.body, color: Colors.textDark },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  permissionBanner: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  permissionText: { fontSize: FontSize.sm, color: Colors.textMid },
  permissionLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.bold },
});
