import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChoreWithCompletion } from '@shared/chore';

type Weekday =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

const WEEKDAY_INDEX: Record<Weekday, number> = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
};

const MAX_OCCURRENCES = 5;

function storageKey(choreId: string, date: string): string {
  return `alarm:${choreId}:${date}`;
}

function dateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function nextOccurrences(
  recurringDays: Weekday[],
  count: number,
): string[] {
  const results: string[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() + 1); // start from tomorrow

  while (results.length < count) {
    const dow = cursor.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
    const weekdayName = Object.keys(WEEKDAY_INDEX).find(
      (k) => WEEKDAY_INDEX[k as Weekday] === dow,
    ) as Weekday | undefined;
    if (weekdayName && recurringDays.includes(weekdayName)) {
      results.push(dateString(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return results;
}

async function getChoreNotifKeys(choreId: string): Promise<string[]> {
  const all = await AsyncStorage.getAllKeys();
  return all.filter((k) => k.startsWith(`alarm:${choreId}:`));
}

async function cancelAndClearKeys(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  await Promise.all(
    keys.map(async (key) => {
      const notifId = await AsyncStorage.getItem(key);
      if (notifId) await Notifications.cancelScheduledNotificationAsync(notifId);
      await AsyncStorage.removeItem(key);
    }),
  );
}

async function requestPermissionIfNeeded(): Promise<boolean> {
  const { granted, status } = await Notifications.getPermissionsAsync();
  if (granted) return true;
  if (status === 'denied') return false;
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

async function scheduleAlarmsForChore(chore: ChoreWithCompletion): Promise<void> {
  if (!chore.alarmTime || chore.groupId !== null) return;

  const permitted = await requestPermissionIfNeeded();
  if (!permitted) return;

  const existingKeys = await getChoreNotifKeys(chore.id);
  await cancelAndClearKeys(existingKeys);

  const [hourStr, minuteStr] = chore.alarmTime.split(':');
  const hour = parseInt(hourStr, 10);
  const minute = parseInt(minuteStr, 10);

  const dates = nextOccurrences(
    chore.recurringDays as Weekday[],
    MAX_OCCURRENCES,
  );

  for (const dateStr of dates) {
    const fireDate = new Date(`${dateStr}T00:00:00`);
    fireDate.setHours(hour, minute, 0, 0);

    const notifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Chore Reminder',
        body: chore.name,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireDate,
      },
    });

    await AsyncStorage.setItem(storageKey(chore.id, dateStr), notifId);
  }
}

async function cancelAlarmForDate(choreId: string, date: string): Promise<void> {
  const key = storageKey(choreId, date);
  const notifId = await AsyncStorage.getItem(key);
  if (!notifId) return;
  await Notifications.cancelScheduledNotificationAsync(notifId);
  await AsyncStorage.removeItem(key);
}

async function cancelAllAlarmsForChore(choreId: string): Promise<void> {
  const keys = await getChoreNotifKeys(choreId);
  await cancelAndClearKeys(keys);
}

async function rescheduleAll(chores: ChoreWithCompletion[]): Promise<void> {
  const allKeys = await AsyncStorage.getAllKeys();
  const alarmKeys = allKeys.filter((k) => k.startsWith('alarm:'));
  const today = dateString(new Date());

  const staleKeys = alarmKeys.filter((k) => {
    const datePart = k.split(':')[2];
    return datePart !== undefined && datePart < today;
  });
  if (staleKeys.length > 0) {
    await cancelAndClearKeys(staleKeys);
  }

  for (const chore of chores) {
    if (!chore.alarmTime || chore.groupId !== null) continue;
    await scheduleAlarmsForChore(chore);
  }
}

export const alarmScheduler = {
  requestPermissionIfNeeded,
  scheduleAlarmsForChore,
  cancelAlarmForDate,
  cancelAllAlarmsForChore,
  rescheduleAll,
};
