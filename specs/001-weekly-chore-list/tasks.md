---

description: "Task list for Weekly Chore List feature"
---

# Tasks: Weekly Chore List

**Input**: Design documents from `specs/001-weekly-chore-list/`
**Prerequisites**: plan.md ✅, spec.md ✅, data-model.md ✅, contracts/api.md ✅, research.md ✅

## Format: `[ID] [P?] [Story?] Description — file path`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Every task includes an exact file path

## Path Conventions

- Frontend: repo root (`app/`, `components/`, `hooks/`, `services/`, `constants/`, `shared/`)
- Backend: `backend/src/`
- Migrations: `backend/src/migrations/`
- Docker: repo root `docker-compose.yml`

---

## Phase 1: Setup

**Purpose**: Repository structure, Docker, shared types, design tokens

- [ ] T001 Initialize NestJS project in `backend/` (`nest new backend --package-manager npm --strict`)
- [ ] T002 Create `docker-compose.yml` at repo root with PostgreSQL 16 service (`db`) and NestJS backend service (`backend`) reading from `backend/.env`
- [ ] T003 [P] Create shared TypeScript types in `shared/types/chore.ts`, `shared/types/completion.ts`, and `shared/types/user.ts` matching `data-model.md` Shared TypeScript Types section
- [ ] T004 [P] Add `@shared` path alias to `tsconfig.json` (frontend) and `backend/tsconfig.json` pointing to `shared/types/`
- [ ] T005 [P] Replace `constants/theme.ts` with full DESIGN.md token set — colors (teal/coral/gold palette), spacing (xs–xl: 8/16/24/32/48), border-radius (sm/md/lg/xl/round), shadow definitions

**Checkpoint**: Docker starts, shared types compile, theme tokens available

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, auth, API client — MUST be complete before any user story

⚠️ **CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Configure TypeORM async module in `backend/src/database/database.module.ts` loading entities from env `DATABASE_URL`, with `synchronize: false` and `migrationsRun: true`
- [ ] T007 [P] Create `User` TypeORM entity in `backend/src/users/user.entity.ts` with `SortPreference` enum — matches `data-model.md` User entity exactly
- [ ] T008 [P] Create `Chore` TypeORM entity in `backend/src/chores/chore.entity.ts` with `Weekday` enum array column — matches `data-model.md` Chore entity exactly
- [ ] T009 Create `ChoreCompletion` TypeORM entity in `backend/src/completions/chore-completion.entity.ts` with `@Unique(['choreId', 'date'])` — matches `data-model.md` ChoreCompletion entity exactly
- [ ] T010 Generate initial TypeORM migration for all three entities (`npm run migration:generate -- src/migrations/InitSchema`) and verify SQL output in `backend/src/migrations/`
- [ ] T011 Implement `AuthModule` in `backend/src/auth/` — `auth.service.ts` (bcrypt password hash, JWT sign), `auth.controller.ts` (POST /auth/register, POST /auth/login), `auth.module.ts`; apply `JwtAuthGuard` as global guard in `backend/src/main.ts` with `@Public()` decorator exempting auth routes
- [ ] T012 Implement `UsersModule` in `backend/src/users/` — `users.service.ts` (findById, updatePreferences), `users.controller.ts` (GET /users/me, PATCH /users/me), `users.module.ts`
- [ ] T013 Wire `DatabaseModule`, `AuthModule`, and `UsersModule` into `backend/src/app.module.ts`; configure global API prefix `/api/v1` and validation pipe in `backend/src/main.ts`
- [ ] T014 [P] Implement typed API client in `services/api.ts` — base URL from `EXPO_PUBLIC_API_BASE_URL`, reads JWT from SecureStore, sets `Authorization: Bearer` header, typed `get/post/patch/put/delete` methods returning typed responses
- [ ] T015 [P] Implement `hooks/use-auth.ts` — `useLogin()` mutation (calls POST /auth/login, stores JWT + user profile via Expo SecureStore), `useLogout()` (clears storage), `useCurrentUser()` returning cached profile
- [ ] T016 Update `app/_layout.tsx` — read auth state from `use-auth.ts`; redirect unauthenticated users to a login screen before rendering tab layout; add placeholder `app/login.tsx` screen with email/password form wired to `useLogin()`

**Checkpoint**: `docker compose up -d` starts DB + backend; `POST /auth/register` and `POST /auth/login` return JWT; frontend redirects to login when unauthenticated

---

## Phase 3: User Story 1 — View Today's Chores (Priority: P1) 🎯 MVP

**Goal**: Signed-in user sees today's chores; can navigate forward (max 14 days) and backward (unlimited)

**Independent Test**: Seed chore data via API, open the app — today's chores appear. Tap forward → list updates. Navigate to a day with no chores → empty state shown.

### Backend for User Story 1

- [ ] T017 [US1] Implement `ChoresService.findForDate(userId, date, sortPreference)` in `backend/src/chores/chores.service.ts` — queries chores where `recurringDays @> ARRAY[$day]::weekday[]`, left-joins ChoreCompletion for the given date, returns `ChoreWithCompletion[]` sorted by `createdAt ASC` or `name ASC`
- [ ] T018 [US1] Implement GET `/chores?date=YYYY-MM-DD` in `backend/src/chores/chores.controller.ts` — validates date param, reads sort preference from JWT user, delegates to `ChoresService.findForDate()`; wire `ChoresModule` into `backend/src/app.module.ts`

### Frontend for User Story 1

- [ ] T019 [P] [US1] Create `components/chores/day-navigator.tsx` — displays current date header, prev/next arrow buttons; disables next when date is 14 days ahead of today; calls `onDateChange` callback
- [ ] T020 [P] [US1] Create `components/chores/chore-row.tsx` (display-only for now) — renders chore name with DESIGN.md card styling (white bg, 24pt radius, teal-light left accent bar, `shadow-card`); minimum 72pt touch target height
- [ ] T021 [US1] Add `useChoresForDate(date: string)` query to `hooks/use-chores.ts` — calls GET `/chores?date=`, returns `ChoreWithCompletion[]`; invalidates on date change
- [ ] T022 [US1] Create `components/chores/chore-list.tsx` — renders `ChoreRow` list for a given date; sort toggle button (creation order ↔ alphabetical) calls `PATCH /users/me` and re-sorts locally; empty-state message when list is empty
- [ ] T023 [US1] Replace `app/(tabs)/index.tsx` with the daily chore view — `DayNavigator` on top, `ChoreList` below, loading skeleton while fetching, error state on network failure

**Checkpoint**: User Story 1 independently testable — daily list loads, day navigation works, empty state shows, sort toggle switches order

---

## Phase 4: User Story 2 — Create a New Chore (Priority: P2)

**Goal**: Signed-in user creates a named chore with one or more recurring weekdays

**Independent Test**: Tap "Add Chore", fill name + select days, save. Navigate to a scheduled day — chore appears. Navigate to an unscheduled day — chore absent.

### Backend for User Story 2

- [ ] T024 [US2] Implement `ChoresService.create(userId, dto)` + POST `/chores` in `backend/src/chores/` — validates `name` (non-empty, ≤100 chars), `recurringDays` (≥1 element, valid Weekday values), strips duplicates, persists via TypeORM

### Frontend for User Story 2

- [ ] T025 [US2] Add `useCreateChore()` mutation to `hooks/use-chores.ts` — calls POST `/chores`, invalidates the date-range query cache on success
- [ ] T026 [US2] Build `app/chore/create.tsx` — `TextInput` for chore name (max 100 chars with counter), 7 weekday toggles (Mon–Sun), inline validation errors for empty name / no days selected, Save button calls `useCreateChore()`; navigates back on success
- [ ] T027 [US2] Add "Add Chore" FAB (floating action button, gold pill, DESIGN.md primary CTA style) to `app/(tabs)/index.tsx` that navigates to `app/chore/create.tsx`

**Checkpoint**: User Story 2 independently testable — full create flow works end to end

---

## Phase 5: User Story 4 — Mark Chore as Done & View History (Priority: P2)

**Goal**: Users can toggle completion per day; past days show historical done/undone state

**Independent Test**: Mark "Laundry" done on Monday. Navigate to Tuesday — Laundry not done. Navigate back to Monday — Laundry shows done. Sign out, sign back in — state persists.

### Backend for User Story 4

- [ ] T028 [US4] Implement `CompletionsService` + PUT `/chores/:id/completions/:date` in `backend/src/completions/` — upserts `ChoreCompletion` on `(choreId, date)` unique constraint; validates chore ownership; wire `CompletionsModule` into `backend/src/app.module.ts`
- [ ] T029 [US4] Update `ChoresService.findForDate()` in `backend/src/chores/chores.service.ts` to LEFT JOIN `ChoreCompletion` for the queried date and populate `completedOnDate` on each result

### Frontend for User Story 4

- [ ] T030 [US4] Add `useToggleCompletion(choreId, date)` mutation to `hooks/use-chores.ts` — calls PUT `/chores/:id/completions/:date`, applies optimistic update to cached `ChoreWithCompletion[]` before response
- [ ] T031 [US4] Update `components/chores/chore-row.tsx` — add completion checkbox (teal when done, unchecked when not); single tap on checkbox calls `useToggleCompletion()`; long-press on the row (not the checkbox) shows action menu with Edit and Delete options (stubs for now, wired in US3)

**Checkpoint**: User Story 4 independently testable — tap checkbox to mark done; past days show correct history

---

## Phase 6: User Story 3 — Edit an Existing Chore (Priority: P3)

**Goal**: Long-press a chore → Edit or Delete; edits persist and propagate to all future occurrences

**Independent Test**: Long-press "Laundry", tap Edit, rename to "Laundry (delicates)", remove Thursday, save. Verify new name appears on Mondays only. Long-press, tap Delete, confirm — chore gone from all days.

### Backend for User Story 3

- [ ] T032 [US3] Implement `ChoresService.update(userId, choreId, dto)` + PATCH `/chores/:id` in `backend/src/chores/` — validates ownership, applies partial updates to name/recurringDays with same validation rules as create
- [ ] T033 [US3] Implement `ChoresService.remove(userId, choreId)` + DELETE `/chores/:id` in `backend/src/chores/` — validates ownership, hard-deletes chore (cascade removes completions via TypeORM)

### Frontend for User Story 3

- [ ] T034 [P] [US3] Add `useUpdateChore()` and `useDeleteChore()` mutations to `hooks/use-chores.ts` — call PATCH and DELETE endpoints respectively; invalidate date-range cache on success
- [ ] T035 [P] [US3] Build `app/chore/[id]/edit.tsx` — pre-populated form (same layout as create screen) fetched from cached chore data; Save calls `useUpdateChore()`; Delete button (coral, with confirmation alert) calls `useDeleteChore()` then navigates back
- [ ] T036 [US3] Wire long-press action menu in `components/chores/chore-row.tsx` — "Edit" navigates to `app/chore/[id]/edit.tsx`; "Delete" shows confirmation alert then calls `useDeleteChore()` directly from the list

**Checkpoint**: All user stories independently testable — full CRUD + completion cycle works end to end

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Error handling, type safety, lint compliance, end-to-end validation

- [ ] T037 [P] Add loading skeletons to `app/(tabs)/index.tsx`, `app/chore/create.tsx`, and `app/chore/[id]/edit.tsx` (animated placeholder rows using DESIGN.md cream + teal colors)
- [ ] T038 [P] Add inline validation error display to `app/chore/create.tsx` and `app/chore/[id]/edit.tsx` — show error text below name input and below weekday grid when constraints are violated
- [ ] T039 Add network error banner to `components/chores/chore-list.tsx` — shown when `useChoresForDate()` fails; displays last-cached list if available
- [ ] T040 [P] Run `npx tsc --noEmit` at repo root and `cd backend && npx tsc --noEmit`; fix all type errors before closing
- [ ] T041 [P] Run `npm run lint` at repo root and `cd backend && npm run lint`; fix all lint errors before closing
- [ ] T042 Run the quickstart.md validation checklist end-to-end; verify all 10 items pass

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately; T003, T004, T005 parallel
- **Foundational (Phase 2)**: Requires Phase 1 complete — BLOCKS all user stories
  - T007, T008 parallel (different entity files)
  - T014, T015 parallel (different files, no shared state)
  - T009 after T007+T008 (references both entities)
  - T010 after T007+T008+T009 (migration covers all entities)
  - T011 after T010 (needs User table)
  - T012 after T011 (needs UsersService)
  - T013 after T011+T012
  - T016 after T015
- **Phase 3 (US1)**: Requires Foundational complete
  - T017 before T018 (service before controller)
  - T019, T020 parallel (different components)
  - T021 after T018 (hook calls the endpoint)
  - T022 after T021 (list uses the hook)
  - T023 after T019+T022 (screen uses both)
- **Phase 4 (US2)**: Requires Foundational; runs parallel with US1 backend tasks
  - T024 before T025; T025 before T026; T026 before T027
- **Phase 5 (US4)**: Requires US1 frontend complete (completion shown in ChoreRow)
  - T028 before T029; T029 before T030; T030 before T031
- **Phase 6 (US3)**: Requires Foundational; T034+T035 parallel; T036 after both
- **Polish (Phase 7)**: Requires all user stories complete; T037+T038+T040+T041 parallel

### User Story Independence

- **US1 (P1)**: Starts after Foundational — no story dependencies
- **US2 (P2)**: Starts after Foundational — no dependency on US1 frontend
- **US4 (P2)**: Starts after US1 frontend complete (ChoreRow must exist)
- **US3 (P3)**: Backend tasks start after Foundational; frontend after US1 frontend

---

## Parallel Opportunities

### Phase 1 (can run in parallel)
```
T003 — shared/types/*
T004 — tsconfig path aliases
T005 — constants/theme.ts
```

### Phase 2 (parallel within foundational)
```
T007 — user.entity.ts     T008 — chore.entity.ts
T014 — services/api.ts    T015 — hooks/use-auth.ts
```

### Phase 3 (US1 frontend, parallel)
```
T019 — components/chores/day-navigator.tsx
T020 — components/chores/chore-row.tsx
```

### Phase 6 (US3 frontend, parallel)
```
T034 — hooks/use-chores.ts mutations
T035 — app/chore/[id]/edit.tsx
```

---

## Implementation Strategy

### MVP First (US1 only — 23 tasks)

1. Phase 1: Setup (T001–T005)
2. Phase 2: Foundational (T006–T016)
3. Phase 3: User Story 1 (T017–T023)
4. Write tests for the API
5. **STOP and VALIDATE**: seed chore data via API, confirm list + navigation work
6. Deploy to device for real-world validation

### Incremental Delivery

1. Setup + Foundational → auth works, DB schema live
2. US1 → daily chore list with navigation (MVP)
3. US2 → chore creation (adds real content)
4. US4 → completion tracking (core to-do loop)
5. US3 → edit + delete (full CRUD)
6. API tests
7. Polish → production-ready

---

## Notes

- `[P]` tasks operate on different files — safe to execute in parallel
- Each story phase ends with an independently testable checkpoint
- No test tasks generated (not requested in spec); add them before US3 if TDD is preferred
- Completion checkbox (US4) and long-press menu (US3) both live in `chore-row.tsx` — implement in order to avoid conflicts
- Sort preference toggle (T022) writes to backend immediately; no debounce needed for this use case
