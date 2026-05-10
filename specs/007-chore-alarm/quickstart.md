# Quickstart: Chore Alarm Notifications

**Branch**: `007-chore-alarm` | **Date**: 2026-05-09

Use these scenarios to validate the feature end-to-end. Each scenario can be run independently.

---

## Scenario 1: Set and receive an alarm (core path)

**Pre-condition**: Logged-in user, device grants notification permission.

1. Open the app and navigate to **Create Chore**.
2. Enter name "Morning Coffee", select today's weekday, leave group as Personal.
3. Enable the alarm toggle. Set alarm time to 2 minutes from now.
4. Tap **Save Chore**.
5. Press the Home button to put the app in the background.
6. Wait for the alarm time.

**Expected**: Device emits sound and vibration. Notification appears with title "Chore Reminder" and body "Morning Coffee". Tapping the notification opens the app.

---

## Scenario 2: Alarm suppressed after completion

**Pre-condition**: A personal chore named "Evening Run" exists, recurring today, alarm set to 5 minutes from now.

1. On the home screen, tap the checkbox on "Evening Run" to mark it complete.
2. Wait for the alarm time.

**Expected**: No alarm fires. Device remains silent.

---

## Scenario 3: Edit alarm time

**Pre-condition**: "Morning Coffee" exists with alarm set to 07:00.

1. Long-press "Morning Coffee" → tap **Edit**.
2. Change alarm time to 08:30. Tap **Save**.
3. Check that no alarm fires at 07:00 on the next scheduled day.
4. Check that an alarm fires at 08:30 on the next scheduled day.

**Expected**: Only the new time triggers; the old time is silently cancelled.

---

## Scenario 4: Remove alarm

**Pre-condition**: A chore exists with an alarm set.

1. Edit the chore. Disable the alarm toggle. Save.
2. Verify the clock icon is gone from the chore list.
3. Wait through the previously configured alarm time.

**Expected**: No alarm fires. Clock icon absent.

---

## Scenario 5: Group chore cannot have alarm

**Pre-condition**: User has at least one group.

1. Open **Create Chore**. Enter any name and recurring day.
2. Change Group from "Personal" to any group.

**Expected**: The alarm toggle is either hidden or disabled. Setting `alarmTime` via the API with a `groupId` returns HTTP 400.

---

## Scenario 6: Notification permission denied

**Pre-condition**: Notification permission is denied for the app (revoke via device Settings if needed).

1. Open **Create Chore** with Personal group selected.
2. Attempt to enable the alarm toggle.

**Expected**: A message is shown explaining that notification permission is required, with an **Open Settings** link. The alarm toggle remains off.

---

## Scenario 7: Chore deleted — alarms cancelled

**Pre-condition**: A personal chore with alarm set to fire later today exists.

1. Long-press the chore → **Delete** → confirm.
2. Wait for the alarm time.

**Expected**: No alarm fires after deletion.
