import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { alarmScheduler } from '../services/alarm-scheduler';
import type { ChoreWithCompletion } from '@shared/chore';

export function useAlarmScheduler(chores: ChoreWithCompletion[]) {
  const choresRef = useRef(chores);
  choresRef.current = chores;

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          void alarmScheduler.rescheduleAll(choresRef.current);
        }
      },
    );
    return () => subscription.remove();
  }, []);

  return {
    scheduleAlarmsForChore: alarmScheduler.scheduleAlarmsForChore,
    cancelAlarmForDate: alarmScheduler.cancelAlarmForDate,
    cancelAllAlarmsForChore: alarmScheduler.cancelAllAlarmsForChore,
    requestPermissionIfNeeded: alarmScheduler.requestPermissionIfNeeded,
  };
}
