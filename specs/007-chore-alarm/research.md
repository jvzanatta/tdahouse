# Research: Chore Alarm Notifications

**Branch**: `007-chore-alarm` | **Date**: 2026-05-09

---

## Decision 1: Notification Library

**Decision**: Use `expo-notifications` (~17.x for Expo SDK 54).

**Rationale**: It is the first-party Expo library for local push notifications, requires no custom native configuration, works on both iOS and Android, and supports scheduling with calendar triggers (day-of-week + time), sound, and vibration out of the box. The project already uses a managed Expo workflow, so this is the obvious choice.

**Alternatives considered**:
- `react-native-push-notification`: Requires bare workflow and manual native config; rejected because the project uses managed Expo.
- `react-native-notifications`: Same native config overhead; rejected.
- Server-side push (FCM / APNs via backend): Overkill for a local household alarm; would require FCM/APNs credentials, backend scheduling infrastructure, and a network connection at fire time. Rejected — YAGNI.

---

## Decision 2: Scheduling Strategy

**Decision**: Pre-schedule the next **5 individual (non-repeating) notification occurrences** per alarmed chore. Re-schedule when the app opens (foreground transition) or whenever a chore is created, updated, or deleted.

**Rationale**: Scheduling individual non-repeating notifications gives fine-grained control: any single occurrence can be cancelled independently by its notification ID. This is essential for the "do not fire if chore is already completed" requirement (FR-007). Repeating weekly calendar triggers cannot cancel individual occurrences — they would have to be cancelled and recreated for the whole series, which introduces race conditions.

Scheduling 5 occurrences per chore means:
- A chore recurring every day: 5 days of coverage (re-scheduled on next app open).
- A chore recurring once a week: 5 weeks of coverage.
- iOS 64 scheduled-notification limit: 5 × 12 active alarmed chores = 60 — safely below the ceiling. A warning is logged when approaching the limit.

**Alternatives considered**:
- Repeating weekly `CalendarTrigger` (one per recurring weekday per chore): simpler scheduling but cannot cancel individual occurrences — rejected because FR-007 requires per-occurrence cancellation.
- Schedule 14-day window ahead: With 10 daily chores that would create 140 notifications, far exceeding the iOS 64 limit — rejected.
- `expo-task-manager` + `expo-background-fetch` for overnight re-scheduling: Minimum background interval is 15 minutes (iOS enforces this). Adds significant complexity for a feature that works fine by re-scheduling on foreground. Deferred to a post-MVP enhancement if needed.

---

## Decision 3: Completion → Cancel Alarm

**Decision**: When a chore is marked as completed for the current day, call `Notifications.cancelScheduledNotificationAsync(id)` for that day's stored notification ID, then delete the ID from AsyncStorage.

**Rationale**: This proactively prevents the alarm from firing rather than reactively dismissing it. The notification receiver handler can dismiss in-app alerts, but the OS-level sound and vibration fire before any JS handler runs. Cancellation is the only reliable way to fulfil FR-007 ("alarm MUST NOT fire if chore is already completed").

**Implementation**: The `useToggleCompletion` hook's `onMutate` optimistic callback (which already runs before the server response) is the right place to call the cancellation. This way the alarm is cancelled even if the server request is still in-flight.

---

## Decision 4: Notification ID Tracking

**Decision**: Store notification IDs in AsyncStorage under the key pattern `alarm:{choreId}:{YYYY-MM-DD}` mapping to the `notificationId` string returned by `scheduleNotificationAsync`.

**Rationale**: We need to look up a notification ID by chore + date in two places: (a) when a chore is completed (cancel today's alarm) and (b) when a chore is updated/deleted (cancel all future alarms). AsyncStorage is the appropriate lightweight persistent store for this — it does not need to be synced with the backend and is local to the device.

**Key structure**:
```
alarm:chore-uuid:2026-05-12  →  "expo-notification-id-abc"
alarm:chore-uuid:2026-05-19  →  "expo-notification-id-def"
```

All keys for a chore can be found with `AsyncStorage.getAllKeys()` filtered by prefix `alarm:{choreId}:`.

---

## Decision 5: Permission Flow

**Decision**: Request notification permission the first time a user attempts to toggle the alarm switch on any chore. If permission is denied, show an inline message with a "Open Settings" link. Do not re-prompt automatically; instead show the inline message on subsequent alarm toggle attempts if permission is still denied.

**Rationale**: Expo recommends requesting permission in context (not on cold launch). This matches iOS and Android best practices — the OS permission dialog should be shown at the moment the user clearly wants the feature, not before. The "Open Settings" deep link approach is the standard pattern when the user has previously denied permission.

---

## Decision 6: Background Refresh

**Decision**: Re-schedule alarms when the app transitions to the foreground using React Native's `AppState` API. No background task scheduling for MVP.

**Rationale**: `expo-background-fetch` has a minimum interval of 15 minutes enforced by iOS, cannot run on demand, and adds dependency complexity. For a household app, re-scheduling on foreground is sufficient: if the user opens the app at least once per 5 days (the scheduling window), alarms are always covered. This is a reasonable constraint for a personal-use app.

---

## Decision 7: `alarmTime` Storage Format

**Decision**: Store as `VARCHAR(5)` in the format `HH:MM` (24-hour, e.g., `"07:30"`). Stored on the `chores` table. Returned in all chore API responses as part of `ChoreWithCompletion`.

**Rationale**: Simple and portable. Time is always displayed and stored in local device time (no timezone conversion needed for a single-household app). 24-hour format avoids AM/PM ambiguity. The 5-character constraint (2-colon-2) is validated server-side with a regex: `/^([01]\d|2[0-3]):[0-5]\d$/`.

**Constraint enforced on backend**: If `groupId IS NOT NULL`, `alarmTime` MUST be `NULL`. The service layer rejects any request that sets a non-null `alarmTime` on a group chore (FR-011, FR-012).

---

## Decision 8: Alarm Time Picker UI

**Decision**: Use React Native's `DateTimePicker` from `@react-native-community/datetimepicker` (included with Expo managed workflow via `expo` package) in `time` mode. Show an enable/disable toggle; when enabled, show the time picker inline. When disabled, set `alarmTime` to `null`.

**Rationale**: The native time picker gives OS-native UX (scroll wheels on iOS, clock dialog on Android) without custom UI. It is already available in managed Expo without additional installs. The toggle-first pattern is cleaner than always showing the time picker — most chores won't have alarms.

**Alternative considered**: A text input for time (HH:MM) — rejected because it requires custom validation and is worse UX than the native picker.
