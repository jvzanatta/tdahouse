# Feature Specification: Chore Alarm Notifications

**Feature Branch**: `007-chore-alarm`  
**Created**: 2026-05-09  
**Status**: Draft  
**Input**: User description: "permita que uma tarefa possa ter um alarme. ao criar/editar a tarefa deve haver um campo de horário para definir quando uma tarefa deve disparar um alarme. o app entao deve emitir um alerta sonoro e vibracoes para alertar o usuario"

## Clarifications

### Session 2026-05-09

- Q: For group chores, should the alarm fire for all members of the group, or only for the specific member who set it? → A: Alarms are only for personal (non-group) chores. Group chores do not support alarms.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set an Alarm on a Personal Chore (Priority: P1)

A user wants to be reminded to do a personal (non-group) recurring chore at a specific time of day. When creating or editing a personal chore, they can optionally set an alarm time (e.g., 07:30). On every day that chore is scheduled, the app triggers an alert with sound and vibration at the configured time, even if the app is in the background or closed.

**Why this priority**: This is the core value proposition of the feature — without alarm scheduling, nothing else has meaning. A user who sets a single alarm and receives the notification has experienced the full feature.

**Independent Test**: Create a personal chore scheduled for today's weekday, set an alarm time a few minutes in the future. Minimize the app. Verify the device plays sound and vibrates at the configured time, and the notification shows the chore name.

**Acceptance Scenarios**:

1. **Given** a user is creating a new personal chore, **When** they enable the alarm toggle and select a time (e.g., 08:00), **Then** the alarm time is saved with the chore and the chore list shows an alarm indicator.
2. **Given** a personal chore with an alarm is scheduled for today, **When** the configured time arrives, **Then** the device emits sound and vibration with a notification message containing the chore name.
3. **Given** a personal chore with an alarm is scheduled for today and the chore has already been marked as completed, **When** the configured alarm time arrives, **Then** no alarm fires for that day.
4. **Given** a personal chore with an alarm set to 09:00 is scheduled for Monday and Wednesday, **When** it is Monday at 09:00, **Then** the alarm fires; **When** it is Tuesday at 09:00, **Then** no alarm fires.

---

### User Story 2 - Edit or Remove an Alarm (Priority: P2)

A user who previously set an alarm on a personal chore wants to change the time or disable it entirely. When editing the chore, they can update the alarm time or clear the alarm with a single action.

**Why this priority**: Alarms are per-chore persistent settings. Without the ability to edit or remove them, users are locked into their initial choice and must delete/recreate chores to fix mistakes.

**Independent Test**: Open a personal chore that has an alarm set, change the time, save. Verify the alarm fires at the new time. Then clear the alarm and verify no alarm fires on the next scheduled day.

**Acceptance Scenarios**:

1. **Given** a personal chore with an existing alarm, **When** the user edits the chore and changes the alarm time, **Then** future alarms fire at the new time and pending alarms at the old time are cancelled.
2. **Given** a personal chore with an existing alarm, **When** the user edits the chore and removes the alarm, **Then** no further alarms fire for that chore.
3. **Given** a personal chore with no alarm, **When** the user edits the chore and adds an alarm time, **Then** the alarm is scheduled from that point forward.

---

### Edge Cases

- What happens if a personal chore with an alarm is deleted? All pending alarms for that chore are cancelled immediately.
- What if the alarm time has already passed when the chore is created today? The alarm fires on the next scheduled day.
- What if multiple personal chores have alarms at the same time? All fire simultaneously as separate notifications.
- What if the device is in silent/do-not-disturb mode? The alarm respects the device's system-level notification settings; this is out of scope to override.
- What if the app has not been granted notification permissions? The app prompts the user for permissions when they first set an alarm; if denied, it shows a message explaining alarms require permission.
- What if a personal chore is moved to a group (its `groupId` is changed from null to a group)? The alarm is automatically removed, since group chores do not support alarms.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to set an optional alarm time (hour and minute) when creating or editing a personal chore (a chore not assigned to any group).
- **FR-002**: Users MUST be able to remove an alarm from a personal chore they are editing.
- **FR-003**: On each day a personal chore is scheduled, if an alarm time is set, the system MUST trigger a notification with sound and vibration at the configured time.
- **FR-004**: Alarm notifications MUST fire even when the app is in the background or fully closed.
- **FR-005**: Each alarm notification MUST display the chore name so the user knows which chore requires attention.
- **FR-006**: Tapping an alarm notification MUST open the app.
- **FR-007**: The alarm MUST NOT fire on a given day if the personal chore has already been marked as completed for that day.
- **FR-008**: When an alarm time is updated or an alarm is removed, any previously scheduled notifications for that chore MUST be cancelled and rescheduled (or not rescheduled) accordingly.
- **FR-009**: If the app does not have notification permissions, it MUST request them from the user the first time they attempt to set an alarm, and MUST display an informational message if permission is denied.
- **FR-010**: The chore list MUST display a visual indicator (e.g., a clock icon) on any personal chore that has an alarm configured.
- **FR-011**: Group chores MUST NOT support alarms. The alarm field MUST NOT be displayed when creating or editing a chore that is assigned to a group.
- **FR-012**: If a personal chore with an alarm is moved to a group, the alarm MUST be automatically removed.

### Key Entities

- **Chore**: Existing entity. Personal chores (those with no group assignment) gain one optional attribute: `alarmTime` — a time-of-day value (hour and minute) indicating when the alarm fires on scheduled days. `null` means no alarm. Group chores always have `alarmTime = null`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can set or remove an alarm on any personal chore in under 30 seconds from the chore create/edit screen.
- **SC-002**: Alarm notifications fire within 60 seconds of the configured time on all scheduled days.
- **SC-003**: Alarm notifications fire correctly when the app is in the background or closed on 100% of scheduled occurrences (within device OS notification delivery constraints).
- **SC-004**: Zero spurious alarms fire for chores that have been completed for that day.
- **SC-005**: 100% of alarms for deleted chores are cancelled within 5 seconds of deletion.

## Assumptions

- Alarm times are local device time (no timezone conversion required; the app is a personal household tool used on one device or devices in the same timezone).
- The alarm fires on every recurring day the chore is scheduled — there is no per-day alarm override.
- Alarms are purely notification-based; the app does not need to play audio independently of the OS notification system.
- The existing chore data model stores `recurringDays` (weekdays) — alarm scheduling uses this field to determine which days to fire.
- Snooze functionality is out of scope for this feature.
- Alarm time precision is per-minute (no seconds).
- Only personal chores (not assigned to any group) can have alarms.
