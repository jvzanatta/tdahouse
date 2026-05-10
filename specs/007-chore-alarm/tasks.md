# Tasks: Chore Alarm Notifications

**Input**: Design documents from `/specs/007-chore-alarm/`
**Branch**: `007-chore-alarm` | **Date**: 2026-05-09

**Tests**: Included per constitution (unit tests required for service layer and non-trivial logic).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to
- Exact file paths in every description

---

## Phase 1: Setup

**Purpose**: Install the new dependency required by this feature.

- [x] T001 Install expo-notifications in mobile/ by running `npx expo install expo-notifications` (adds entry to package.json and expo config)

**Checkpoint**: `expo-notifications` available as an import in the mobile project

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Backend DB column, entity, shared types, and service validation that BOTH user stories depend on. No US work can begin until this phase is complete.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T002 Create migration `backend/src/migrations/<timestamp>-AddChoreAlarmTime.ts` — `ALTER TABLE chores ADD COLUMN alarm_time VARCHAR(5) NULL` (up) / `DROP COLUMN alarm_time` (down)
- [x] T003 [P] Add `alarmTime` column to Chore entity in `backend/src/chores/chore.entity.ts` — `@Column({ nullable: true, type: 'varchar', length: 5, name: 'alarm_time' }) alarmTime!: string | null`
- [x] T004 [P] Update shared types in `shared/types/chore.ts` — add `alarmTime: string | null` to `ChoreWithCompletion`; add `alarmTime?: string | null` to `CreateChoreDto` and `UpdateChoreDto`
- [x] T005 Add `validateAlarmTime(alarmTime, groupId)` helper to `backend/src/chores/chores.service.ts` and wire it into `create()` and `update()` — validates HH:MM regex, throws `BadRequestException` on invalid format or non-null alarmTime with non-null groupId; in `update()` force `alarmTime = null` when groupId changes from null to non-null
- [x] T006 Update `findForDate()` in `backend/src/chores/chores.service.ts` to include `alarmTime` in the mapped `ChoreWithCompletion` return objects

**Checkpoint**: `POST /chores` and `PATCH /chores/:id` accept `alarmTime`; `GET /chores?date=` returns `alarmTime`. Foundation ready.

---

## Phase 3: User Story 1 — Set an Alarm on a Personal Chore (Priority: P1) 🎯 MVP

**Goal**: User can toggle an alarm on any personal (non-group) chore, pick an HH:MM time, and receive a device notification (sound + vibration) when that chore is due. Completing the chore cancels the pending alarm.

**Independent Test**: Create a personal chore with an alarm set to 2 minutes from now (today's weekday). Wait — notification fires with title "Chore Reminder" and body matching the chore name. Mark it complete before the alarm; verify alarm does not fire.

### Tests for User Story 1 ⚠️ Write first, verify they FAIL before implementation

- [x] T007 [P] [US1] Add backend unit tests for `alarmTime` validation in `backend/src/chores/chores.service.spec.ts`:
  - `create` with valid `alarmTime` saves value on chore
  - `create` with invalid format throws `BadRequestException`
  - `create` with non-null `alarmTime` + non-null `groupId` throws `BadRequestException`
  - `update` changing `groupId` from null to non-null forces `alarmTime = null`
  - `findForDate` includes `alarmTime` in returned objects
- [x] T008 [P] [US1] Create `mobile/services/alarm-scheduler.test.ts` — mock `expo-notifications` and `@react-native-async-storage/async-storage`; test:
  - `scheduleAlarmsForChore` schedules exactly 5 notifications and stores IDs in AsyncStorage
  - `cancelAlarmForDate` calls `cancelScheduledNotificationAsync` with correct ID
  - `cancelAllAlarmsForChore` cancels all stored notifications for a chore
  - `rescheduleAll` removes stale past-date entries and reschedules upcoming ones
  - Chore with `alarmTime = null` → no notifications scheduled
  - Chore with `groupId != null` → no notifications scheduled

### Implementation for User Story 1

- [x] T009 [P] [US1] Create `mobile/services/alarm-scheduler.ts` — implement `requestPermissionIfNeeded`, `scheduleAlarmsForChore`, `cancelAlarmForDate`, `cancelAllAlarmsForChore`, `rescheduleAll` per plan.md Phase 2 specification; all scheduling logic isolated here; no other file touches `expo-notifications` directly
- [x] T010 [P] [US1] Register `Notifications.setNotificationHandler` in `mobile/app/_layout.tsx` — `shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false`; configure Android notification channel with `importance: AndroidImportance.HIGH`
- [x] T011 [US1] Create `mobile/hooks/use-alarm-scheduler.ts` — `useEffect` on `AppState` change to `active` → call `alarmScheduler.rescheduleAll(chores)`; export `scheduleAlarmsForChore`, `cancelAlarmForDate`, `cancelAllAlarmsForChore` wrappers (depends on T009)
- [x] T012 [US1] Wire `useAlarmScheduler` in `mobile/app/(tabs)/index.tsx` — call the hook once so the AppState listener is always active while home screen is mounted; pass `chores` from `useChoresForDate` (depends on T011)
- [x] T013 [P] [US1] Add alarm section to `mobile/app/chore/create.tsx` — alarm toggle (hidden when `groupId !== null`); when toggled on: call `requestPermissionIfNeeded`, show inline error if denied; show `DateTimePicker` in `time` mode when enabled; set `alarmTime = null` when group changes from Personal to a group; pass `alarmTime` in `createChore` mutation; on success call `scheduleAlarmsForChore(savedChore)`
- [x] T014 [US1] Update `mobile/components/chores/chore-row.tsx` — show clock icon (e.g., `Ionicons` `alarm-outline`) when `chore.alarmTime != null`; in `useToggleCompletion.onMutate` when marking complete call `cancelAlarmForDate(chore.id, date)` (depends on T009)
- [x] T014b [US1] Wire `cancelAllAlarmsForChore` into the chore delete mutation in `mobile/hooks/use-chores.ts` (or wherever `useDeleteChore` is defined) — call `alarmScheduler.cancelAllAlarmsForChore(chore.id)` in `onSuccess`; required for SC-005 ("100% of alarms for deleted chores are cancelled within 5 s") and the spec Edge Cases deletion scenario (depends on T009)

**Checkpoint**: User Story 1 fully functional — personal chore alarm can be set, fires on schedule, cancelled when completed, and cancelled when the chore is deleted.

---

## Phase 4: User Story 2 — Edit or Remove an Alarm (Priority: P2)

**Goal**: User can open an existing chore, change the alarm time or remove it entirely. Moving a chore to a group automatically removes its alarm.

**Independent Test**: Chore exists with alarm at 07:00. Edit → change to 08:30 → save. Verify old alarm does not fire at 07:00 and new alarm fires at 08:30. Separately: edit chore → disable toggle → save → verify clock icon gone and no alarm fires.

### Implementation for User Story 2

- [x] T015 [US2] Add alarm section to `mobile/app/chore/[id]/edit.tsx` — pre-populate toggle and `DateTimePicker` from `chore.alarmTime`; same group-hide logic as create.tsx; on alarm toggle enable call `requestPermissionIfNeeded()` and show inline denial message (with "Open Settings" link) if rejected — keeping toggle off, identical to T013 permission flow; on save success: if alarm was removed call `cancelAllAlarmsForChore(chore.id)`, otherwise call `scheduleAlarmsForChore(updatedChore)` which cancels old IDs and reschedules; pass `alarmTime` in `updateChore` mutation (depends on T009, T011)

**Checkpoint**: User Stories 1 and 2 both work independently. Alarms can be set, edited, removed, and automatically cleared when chores are moved to a group.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Type safety verification and end-to-end scenario validation.

- [x] T016 [P] Run `tsc --noEmit` in `backend/` and fix any type errors introduced by the new `alarmTime` field
- [x] T017 [P] Run `tsc --noEmit` in `mobile/` and fix any type errors from the shared type additions and new components
- [ ] T018 Run end-to-end validation for all 7 scenarios in `specs/007-chore-alarm/quickstart.md` — Scenario 1 (set + receive), Scenario 2 (suppressed after completion), Scenario 3 (edit time), Scenario 4 (remove alarm), Scenario 5 (group chore cannot have alarm), Scenario 6 (permission denied), Scenario 7 (delete cancels alarms)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — **BLOCKS all user stories**
- **US1 (Phase 3)**: Depends on Phase 2 completion
- **US2 (Phase 4)**: Depends on Phase 2 completion; reuses `alarm-scheduler.ts` from Phase 3 (T009) — T015 depends on T009 and T011; T014b (deletion) is part of US1 Phase 3
- **Polish (Phase 5)**: Depends on Phases 3 + 4

### Within Each User Story

- Tests (T007, T008) written first and verified failing before implementation
- AlarmScheduler service (T009) before hook (T011) before home screen wiring (T012)
- AlarmScheduler service (T009) before chore-row integration (T014)
- Foundational service changes (T005, T006) before backend tests (T007)

### Parallel Opportunities

- T002, T003, T004 can all run in parallel (different files)
- T007 and T008 can run in parallel (different codebases)
- T009 and T010 can run in parallel (different files)
- T013 and T014 can run in parallel once T009 is complete (different files)
- T016 and T017 can run in parallel

---

## Parallel Example: Phase 2

```bash
# Run in parallel:
Task T002: Create migration file
Task T003: Update Chore entity
Task T004: Update shared types

# Then sequentially:
Task T005: Add validateAlarmTime to ChoresService (depends on T003, T004)
Task T006: Update findForDate (depends on T005)
```

## Parallel Example: User Story 1

```bash
# Run in parallel first (tests):
Task T007: Backend unit tests for alarmTime
Task T008: AlarmScheduler unit tests

# Run in parallel (implementation, after tests written):
Task T009: AlarmScheduler service
Task T010: Register notification handler in _layout.tsx

# Then T011 (depends on T009)
# Then T012 (depends on T011) and T013 + T014 in parallel
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Install expo-notifications
2. Complete Phase 2: Backend foundation (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (tests + implementation)
4. **STOP and VALIDATE**: Run Scenarios 1, 2, 6, 7 from quickstart.md
5. Ship MVP — personal chore alarms working end-to-end

### Incremental Delivery

1. Phase 1 + 2 → Backend ready
2. Phase 3 → US1 complete → alarms can be created and fired → MVP
3. Phase 4 → US2 complete → alarms can be edited/removed
4. Phase 5 → Type-safe + all scenarios validated

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [US1]/[US2] labels map tasks to user stories for traceability
- `alarm-scheduler.ts` is the ONLY file that imports `expo-notifications` — all other files call its exported functions
- iOS 64 scheduled-notification limit: max 5 occurrences × 12 chores = 60 (safe; log warning if approaching)
- `alarm:{choreId}:{YYYY-MM-DD}` AsyncStorage key pattern must be consistent across all AlarmScheduler methods
- Alarm cancellation happens in `onMutate` (optimistic phase) so it fires before server round-trip
- Run migration before starting any backend tests: `npm run migration:run` inside `backend/`
