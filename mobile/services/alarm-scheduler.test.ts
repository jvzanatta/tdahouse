import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { alarmScheduler } from './alarm-scheduler';
import type { ChoreWithCompletion } from '@shared/chore';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  getAllKeys: jest.fn(),
}));

const mockNotifications = Notifications as jest.Mocked<typeof Notifications>;
const mockStorage = AsyncStorage as unknown as {
  getItem: jest.Mock;
  setItem: jest.Mock;
  removeItem: jest.Mock;
  getAllKeys: jest.Mock;
};

const makeChore = (overrides: Partial<ChoreWithCompletion> = {}): ChoreWithCompletion => ({
  id: 'chore-1',
  userId: 'user-1',
  name: 'Morning Run',
  recurringDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
  alarmTime: '07:30',
  groupId: null,
  completedOnDate: false,
  createdAt: new Date().toISOString(),
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockStorage.getAllKeys.mockResolvedValue([]);
  mockStorage.getItem.mockResolvedValue(null);
  mockStorage.setItem.mockResolvedValue(undefined);
  mockStorage.removeItem.mockResolvedValue(undefined);
  (mockNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
    granted: true,
    status: 'granted',
  });
  (mockNotifications.scheduleNotificationAsync as jest.Mock).mockResolvedValue(
    'notif-id-abc',
  );
});

describe('requestPermissionIfNeeded', () => {
  it('returns true when permission already granted', async () => {
    const result = await alarmScheduler.requestPermissionIfNeeded();
    expect(result).toBe(true);
    expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('requests permission when not granted and returns result', async () => {
    (mockNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'undetermined',
    });
    (mockNotifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: true,
      status: 'granted',
    });
    const result = await alarmScheduler.requestPermissionIfNeeded();
    expect(result).toBe(true);
    expect(mockNotifications.requestPermissionsAsync).toHaveBeenCalled();
  });

  it('returns false when permission denied', async () => {
    (mockNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'denied',
    });
    (mockNotifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'denied',
    });
    const result = await alarmScheduler.requestPermissionIfNeeded();
    expect(result).toBe(false);
  });
});

describe('scheduleAlarmsForChore', () => {
  it('schedules up to 5 upcoming occurrences and stores IDs', async () => {
    const chore = makeChore();
    await alarmScheduler.scheduleAlarmsForChore(chore);

    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(5);
    expect(mockStorage.setItem).toHaveBeenCalledTimes(5);

    const firstSetCall = mockStorage.setItem.mock.calls[0];
    expect(firstSetCall[0]).toMatch(/^alarm:chore-1:\d{4}-\d{2}-\d{2}$/);
    expect(firstSetCall[1]).toBe('notif-id-abc');
  });

  it('does not schedule when alarmTime is null', async () => {
    await alarmScheduler.scheduleAlarmsForChore(makeChore({ alarmTime: null }));
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('does not schedule when groupId is non-null', async () => {
    await alarmScheduler.scheduleAlarmsForChore(
      makeChore({ groupId: 'group-1' }),
    );
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('does not schedule when permission is not granted', async () => {
    (mockNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'denied',
    });
    (mockNotifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'denied',
    });
    await alarmScheduler.scheduleAlarmsForChore(makeChore());
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('includes chore name in notification body', async () => {
    await alarmScheduler.scheduleAlarmsForChore(makeChore());
    const calls = (mockNotifications.scheduleNotificationAsync as jest.Mock).mock.calls;
    expect(calls[0][0].content.body).toBe('Morning Run');
    expect(calls[0][0].content.title).toBe('Chore Reminder');
  });

  it('cancels existing alarms before rescheduling', async () => {
    mockStorage.getAllKeys.mockResolvedValue(['alarm:chore-1:2026-05-10']);
    mockStorage.getItem.mockResolvedValue('old-notif-id');
    await alarmScheduler.scheduleAlarmsForChore(makeChore());
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'old-notif-id',
    );
  });
});

describe('cancelAlarmForDate', () => {
  it('cancels the notification for the given chore and date', async () => {
    mockStorage.getItem.mockResolvedValue('notif-id-xyz');
    await alarmScheduler.cancelAlarmForDate('chore-1', '2026-05-12');
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'notif-id-xyz',
    );
    expect(mockStorage.removeItem).toHaveBeenCalledWith('alarm:chore-1:2026-05-12');
  });

  it('is a no-op when no notification ID is stored', async () => {
    mockStorage.getItem.mockResolvedValue(null);
    await alarmScheduler.cancelAlarmForDate('chore-1', '2026-05-12');
    expect(mockNotifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});

describe('cancelAllAlarmsForChore', () => {
  it('cancels all stored notifications for the chore', async () => {
    mockStorage.getAllKeys.mockResolvedValue([
      'alarm:chore-1:2026-05-12',
      'alarm:chore-1:2026-05-19',
      'alarm:chore-2:2026-05-12',
    ]);
    mockStorage.getItem
      .mockResolvedValueOnce('notif-a')
      .mockResolvedValueOnce('notif-b');
    await alarmScheduler.cancelAllAlarmsForChore('chore-1');
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-a');
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-b');
    expect(mockStorage.removeItem).toHaveBeenCalledTimes(2);
  });

  it('is a no-op when no notifications exist for the chore', async () => {
    mockStorage.getAllKeys.mockResolvedValue(['alarm:chore-2:2026-05-12']);
    await alarmScheduler.cancelAllAlarmsForChore('chore-1');
    expect(mockNotifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});

describe('rescheduleAll', () => {
  it('cleans up stale past-date entries', async () => {
    const pastDate = '2020-01-01';
    mockStorage.getAllKeys.mockResolvedValue([`alarm:chore-1:${pastDate}`]);
    mockStorage.getItem.mockResolvedValue('old-notif');
    const chore = makeChore({ recurringDays: ['WEDNESDAY'] });
    await alarmScheduler.rescheduleAll([chore]);
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('old-notif');
  });

  it('does not schedule for group chores', async () => {
    mockStorage.getAllKeys.mockResolvedValue([]);
    await alarmScheduler.rescheduleAll([makeChore({ groupId: 'group-1' })]);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
