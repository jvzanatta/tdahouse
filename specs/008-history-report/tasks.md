# Tasks: Task History Report Download

**Input**: Design documents from `specs/008-history-report/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/api.md ✅, quickstart.md ✅

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies between those tasks)
- **[Story]**: Which user story the task belongs to (US1, US2)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install new dependencies and create the shared type that both backend and mobile depend on.

- [x] T001 Install expo-file-system and expo-sharing in mobile/ (`cd mobile && npx expo install expo-file-system expo-sharing`)
- [x] T002 [P] Create `shared/types/report.ts` with `ChoreStatus` type alias and `HistoryReportRow` interface (date: string, choreName: string, status: ChoreStatus, group: string)

**Checkpoint**: Shared type published — backend and mobile can both import `HistoryReportRow`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Create the NestJS Reports module skeleton so both the service and controller can be implemented in parallel.

**⚠️ CRITICAL**: Module registration must complete before the backend can start with the new endpoint.

- [x] T003 Create `backend/src/reports/reports.module.ts` importing `TypeOrmModule.forFeature([Chore, ChoreCompletion, Group, UserGroup])` and providing `ReportsService` and `ReportsController`
- [x] T004 Register `ReportsModule` in `backend/src/app.module.ts` imports array

**Checkpoint**: Module wired — service and controller stubs can now be implemented

---

## Phase 3: User Story 1 — Download 6-Month Chore History Report (Priority: P1) 🎯 MVP

**Goal**: Tapping the history button fetches the last 6 months of chore history, serialises it to CSV, and opens the native share sheet.

**Independent Test**: Tap the history icon on the home screen → share sheet opens with a CSV file containing rows for completed/missed chores from the last 6 months.

### Tests for User Story 1

> **Write tests first — ensure they FAIL before implementing the service.**

- [x] T005 [P] [US1] Write unit tests for `ReportsService.getHistory` in `backend/src/reports/reports.service.spec.ts` covering: scheduled day emits row; non-scheduled day emits no row; completion=true → 'completed'; completion=false → 'missed'; no completion record → 'missed'; group chore populates `group` field; personal chore has empty `group`; rows sorted date DESC; empty chores list returns []; boundary dates (startDate and today) are both included
- [x] T006 [P] [US1] Write integration test for `GET /reports/history` in `backend/src/reports/reports.controller.spec.ts`: valid JWT returns 200 with array; missing JWT returns 401

### Implementation for User Story 1

- [x] T007 [P] [US1] Implement `ReportsService.getHistory(userId: string): Promise<HistoryReportRow[]>` in `backend/src/reports/reports.service.ts` — compute 6-month window; LEFT JOIN chores→group; bulk-query completions; build `Map<choreId|date, boolean>`; iterate days; expand recurringDays; sort DESC (see quickstart.md algorithm)
- [x] T008 [US1] Implement `ReportsController` in `backend/src/reports/reports.controller.ts` — `@Get('history')` handler delegating to `ReportsService.getHistory(req.user.sub)`, protected by existing global `JwtAuthGuard`
- [x] T009 [P] [US1] Implement `mobile/hooks/use-history-report.ts` exporting `useHistoryReport()` returning `{ downloadReport, isGenerating }` — calls `get<HistoryReportRow[]>('/reports/history')`; serialises to CSV with `escapeCell` helper and header row; writes to `FileSystem.cacheDirectory + 'chore-history.csv'` via `expo-file-system`; opens `Sharing.shareAsync` via `expo-sharing`; handles empty array (returns false to signal caller to show message); handles thrown errors

**Checkpoint**: `GET /api/v1/reports/history` returns data; `useHistoryReport` generates and shares the CSV file when called.

---

## Phase 4: User Story 2 — History Icon Visible on Home Screen (Priority: P2)

**Goal**: History icon button always visible on the home screen without scrolling, wired to the download hook.

**Independent Test**: Open the app home screen → Ionicons `time-outline` icon is visible in the top-right without scrolling. Tapping it triggers loading indicator, then share sheet (or empty-state Alert).

### Implementation for User Story 2

- [x] T010 [US2] Modify `mobile/app/(tabs)/index.tsx` — add `TouchableOpacity` with `Ionicons name="time-outline"` positioned top-right (absolute or header-area style); call `useHistoryReport()`; show `ActivityIndicator` while `isGenerating`; on empty history show `Alert.alert` informing user; on error show `Alert.alert` with error message; disable button while generating to prevent duplicate taps

**Checkpoint**: History icon visible on home screen; complete end-to-end flow functional (tap → loading → share sheet or empty message).

---

## Phase 5: Polish & Cross-Cutting Concerns

- [x] T011 [P] Type-check the backend (`cd backend && npx tsc --noEmit`) and confirm no strict-mode errors in the new reports module
- [x] T012 [P] Type-check the mobile app (`cd mobile && npx tsc --noEmit`) and confirm no strict-mode errors in the new hook and home screen changes
- [ ] T013 Run the quickstart.md testing checklist manually: happy path (history exists → CSV shared), empty history (0 rows → Alert shown), error path (network off → Alert shown), boundary dates (first and last day of 6-month window appear in CSV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on T002 (shared type) — module registration imports the type
- **Phase 3 (US1)**: Depends on Phase 2 completion — service uses the registered repositories; hook imports `HistoryReportRow`
- **Phase 4 (US2)**: Depends on T009 — home screen imports the hook
- **Phase 5 (Polish)**: Depends on all story phases complete

### User Story Dependencies

- **US1 (P1)**: Depends on Phase 2 — no dependency on US2
- **US2 (P2)**: Depends on T009 (hook must exist before home screen wires it up)

### Within Phase 3 (US1)

- T005, T006 (tests) are parallel — write them simultaneously
- T007, T009 (backend service + mobile hook) are parallel — different repositories
- T008 (controller) depends on T007 (service must be injectable)

### Parallel Opportunities

- T001 and T002 can run in parallel (different repos, different files)
- T003 and T004 can run in parallel with T002 if types are stubbed first
- T005, T006, T007, T009 are all parallelisable within Phase 3

---

## Parallel Example: Phase 3 (User Story 1)

```bash
# Start all these simultaneously:

Task T005: "Write unit tests for ReportsService in backend/src/reports/reports.service.spec.ts"
Task T006: "Write integration test for GET /reports/history in backend/src/reports/reports.controller.spec.ts"
Task T007: "Implement ReportsService.getHistory in backend/src/reports/reports.service.ts"
Task T009: "Implement use-history-report.ts in mobile/hooks/use-history-report.ts"

# Then, after T007 completes:
Task T008: "Implement ReportsController in backend/src/reports/reports.controller.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001, T002)
2. Complete Phase 2: Foundational (T003, T004)
3. Complete Phase 3: US1 (T005–T009) — backend service, controller, mobile hook
4. **STOP and VALIDATE**: Call `GET /reports/history` directly; test hook in isolation
5. Then add Phase 4 (US2 home screen button)

### Incremental Delivery

1. T001–T004: Infrastructure ready
2. T005–T009 → US1 complete → backend endpoint live, hook works → MVP
3. T010 → US2 complete → full feature in app
4. T011–T013 → polish and validation

---

## Notes

- `HistoryReportRow` from `shared/types/report.ts` is the contract between backend and mobile — no duplication
- The CSV quoting helper (`escapeCell`) must handle commas, double-quotes, and newlines in chore names
- The `time-outline` icon is from `@expo/vector-icons` (Ionicons) — already installed
- `expo-file-system` writes to `cacheDirectory` (not `documentDirectory`) so the file is temporary and auto-cleaned by the OS
- Backend uses 2 DB queries total regardless of chore count or date range — no N+1
