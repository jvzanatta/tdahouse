# Data Model: Chore Alarm Notifications

**Branch**: `007-chore-alarm` | **Date**: 2026-05-09

---

## Changed Entities

### Chore (existing table: `chores`)

One new nullable column added. All other columns unchanged.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `alarm_time` | `VARCHAR(5)` | `NULL` | `HH:MM` 24-hour format. Always `NULL` when `group_id IS NOT NULL`. |

**Validation rules** (enforced in `ChoresService`):
- Must match regex `/^([01]\d|2[0-3]):[0-5]\d$/` when not null.
- Must be `null` when `groupId !== null` (group chores cannot have alarms).
- Setting a non-null `alarmTime` on a group chore throws `BadRequestException`.
- When a chore's `groupId` is changed from `null` to a value, `alarmTime` is automatically set to `null` (FR-012).

**Migration**: `<timestamp>-AddChoreAlarmTime.ts`
```sql
ALTER TABLE chores ADD COLUMN alarm_time VARCHAR(5) NULL;
```

No data backfill needed (existing chores get `NULL`).

---

## New Client-Side Storage

Not a database table — stored in device AsyncStorage only. No backend persistence.

### Alarm Notification ID Map

**AsyncStorage key pattern**: `alarm:{choreId}:{YYYY-MM-DD}`  
**Value**: Expo notification ID string (UUID-like string returned by `Notifications.scheduleNotificationAsync`).

**Purpose**: Maps each scheduled future alarm occurrence to its notification ID so it can be cancelled individually (on completion or chore edit/delete).

**Lifecycle**:
- **Created**: When `alarmScheduler.scheduleAlarmsForChore(chore)` is called.
- **Deleted on cancel**: When `alarmScheduler.cancelAlarmForDate(choreId, date)` is called (chore completed).
- **All deleted**: When `alarmScheduler.cancelAllAlarmsForChore(choreId)` is called (chore deleted or alarm removed).
- **Stale entries**: Entries for past dates are cleaned up when `alarmScheduler.rescheduleAll(chores)` runs on app foreground.

---

## Shared Type Changes (`shared/types/chore.ts`)

```typescript
// ChoreWithCompletion — add alarmTime
export interface ChoreWithCompletion extends Chore {
  completedOnDate: boolean;
  groupId: string | null;
  alarmTime: string | null;  // NEW: "HH:MM" or null
}

// CreateChoreDto — add optional alarmTime
export interface CreateChoreDto {
  name: string;
  recurringDays: Weekday[];
  groupId?: string | null;
  alarmTime?: string | null;  // NEW
}

// UpdateChoreDto — add optional alarmTime
export interface UpdateChoreDto {
  name?: string;
  recurringDays?: Weekday[];
  groupId?: string | null;
  alarmTime?: string | null;  // NEW
}
```

---

## Backend Entity Change (`backend/src/chores/chore.entity.ts`)

```typescript
@Column({ nullable: true, type: 'varchar', length: 5 })
alarmTime!: string | null;
```
