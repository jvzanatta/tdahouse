---

description: "Task list for Weekly Chore List feature"
---

# Tasks: Weekly Chore List

**Input**: Design documents from `specs/001-weekly-chore-list/`
**Prerequisites**: plan.md ✅, spec.md ✅, data-model.md ✅, contracts/api.md ✅, research.md ✅

**Tests**: Included — constitution Principle IV requires unit tests for all service-layer functions
and integration tests for all API endpoints.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description — file path`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Every task includes an exact file path

## Path Conventions

- Frontend: repo root (`app/`, `components/`, `hooks/`, `services/`, `constants/`, `shared/`)
- Backend: `backend/src/`
- Backend tests (unit): `backend/src/<module>/<name>.spec.ts`
- Backend tests (integration): `backend/test/<name>.e2e-spec.ts`
- Migrations: `backend/src/migrations/`

---

## Phase 1: Setup

**Purpose**: Repository structure, Docker, shared types, design tokens

- [ ] T001 Initialize NestJS project in `backend/` (`nest new backend --package-manager npm --strict`)
- [ ] T002 Create `docker-compose.yml` at repo root with PostgreSQL 16 service (`db`) and NestJS backend service (`backend`) loading env from `backend/.env`; create `backend/.env.example` with `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRY`, `PORT`
- [ ] T003 [P] Create shared TypeScript types in `shared/types/chore.ts`, `shared/types/completion.ts`, and `shared/types/user.ts` matching the Shared TypeScript Types section of `specs/001-weekly-chore-list/data-model.md`
- [ ] T004 [P] Add `@shared` path alias to `tsconfig.json` (frontend, pointing to `./shared/types`) and `backend/tsconfig.json` (pointing to `../shared/types`)
- [ ] T005 [P] Replace `constants/theme.ts` with full DESIGN.md token set — colors (Primary Teal #2BA8A2, Accent Gold #FFD23F, Coral #EF6C4A, Cream #FFF8E7, etc.), spacing (xs:8/sm:16/md:24/lg:32/xl:48), border-radius (sm:8/md:16/lg:24/xl:32/round:9999), shadow style objects

**Checkpoint**: `docker compose up -d` starts DB; shared types compile with `@shared` alias; theme tokens importable

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, auth, API client — MUST be complete before any user story

⚠️ **CRITICAL**: No user story work can begin until this phase is complete

### Database & Entities

- [ ] T006 Configure TypeORM async module in `backend/src/database/database.module.ts` — reads `DATABASE_URL` from env, `synchronize: false`, `migrationsRun: true`, registers all three entities
- [ ] T007 [P] Create `User` TypeORM entity in `backend/src/users/user.entity.ts` with `SortPreference` enum — matches `data-model.md` User entity exactly (UUID PK, email unique, passwordHash, sortPreference, createdAt, updatedAt, OneToMany chores and completions)
- [ ] T008 [P] Create `Chore` TypeORM entity in `backend/src/chores/chore.entity.ts` with `Weekday` enum and `@Column({ type: 'enum', enum: Weekday, array: true })` for `recurringDays` — matches `data-model.md` Chore entity exactly
- [ ] T009 Create `ChoreCompletion` TypeORM entity in `backend/src/completions/chore-completion.entity.ts` with `@Unique(['choreId', 'date'])` and `@Column({ type: 'date' })` for date — matches `data-model.md` ChoreCompletion entity exactly
- [ ] T010 Generate initial TypeORM migration covering all three entities (`npm run migration:generate -- src/migrations/InitSchema`), inspect SQL output for correctness in `backend/src/migrations/`

### Auth Module (building in this feature — project has no pre-existing auth)

- [ ] T011 Implement `AuthModule` in `backend/src/auth/` — `auth.service.ts` (bcrypt hash on register, compare on login, JWT sign with `@nestjs/jwt`), `auth.controller.ts` (POST /api/v1/auth/register, POST /api/v1/auth/login), `auth.module.ts`; configure `JwtAuthGuard` as global guard in `backend/src/main.ts`; create `@Public()` decorator to exempt auth routes
- [ ] T012 [P] Write unit tests for `AuthService` in `backend/src/auth/auth.service.spec.ts` — test: register creates user with hashed password and returns JWT, login with valid credentials returns JWT, login with wrong password throws `UnauthorizedException`
- [ ] T013 Write integration tests for auth endpoints in `backend/test/auth.e2e-spec.ts` (Supertest) — test: POST /auth/register 201 with token, POST /auth/register 409 on duplicate email, POST /auth/login 200 with token, POST /auth/login 401 on wrong password

### Users Module

- [ ] T014 Implement `UsersModule` in `backend/src/users/` — `users.service.ts` (`findById(id)`, `updatePreferences(id, dto)`), `users.controller.ts` (GET /api/v1/users/me, PATCH /api/v1/users/me), `users.module.ts`
- [ ] T015 [P] Write unit tests for `UsersService` in `backend/src/users/users.service.spec.ts` — test: `findById` returns user profile, `updatePreferences` persists new `sortPreference` and returns updated profile
- [ ] T016 Write integration tests for users endpoints in `backend/test/users.e2e-spec.ts` — test: GET /users/me 200 returns profile, PATCH /users/me 200 updates sortPreference, both endpoints return 401 without JWT

### App Bootstrap

- [ ] T017 Wire `DatabaseModule`, `AuthModule`, and `UsersModule` into `backend/src/app.module.ts`; set global API prefix `/api/v1`, global `ValidationPipe`, and global `JwtAuthGuard` in `backend/src/main.ts`

### Frontend Auth Infrastructure

- [ ] T018 [P] Implement typed API client in `services/api.ts` — base URL from `EXPO_PUBLIC_API_BASE_URL`, reads JWT from Expo SecureStore, attaches `Authorization: Bearer <token>` header, typed `get<T>`, `post<T>`, `patch<T>`, `put<T>`, `del<T>` methods; throws on non-2xx responses
- [ ] T019 [P] Implement `hooks/use-auth.ts` — `useLogin()` mutation (calls POST /auth/login via `services/api.ts`, stores JWT and user profile in Expo SecureStore), `useLogout()` (clears SecureStore), `useCurrentUser()` (reads cached profile; returns null if unauthenticated)
- [ ] T020 Update `app/_layout.tsx` to read auth state from `use-auth.ts` and redirect unauthenticated users to `/login`; create `app/login.tsx` with email/password `TextInput` fields, inline error for failed login, and Save button wired to `useLogin()`

**Checkpoint**: `POST /auth/register` and `/auth/login` return JWT; all auth and users unit/integration tests pass; frontend redirects to login when unauthenticated

---

## Phase 3: User Story 1 — View Today's Chores (Priority: P1) 🎯 MVP

**Goal**: Signed-in user sees today's chores; navigates ±days; sees completion status; sort toggle persists

**Independent Test**: Seed chore data via `POST /chores`, open the app — today's chores appear with completion state. Tap forward → list updates. Navigate to a day with no chores → empty state shown.

### Backend for User Story 1

- [ ] T021 [US1] Implement `ChoresService.findForDate(userId, date, sortPreference)` in `backend/src/chores/chores.service.ts` — queries chores where `recurringDays` contains the given weekday (no completion join yet; returns `Chore[]` sorted by `createdAt ASC` or `name ASC`); wire `ChoresModule` into `backend/src/app.module.ts`
- [ ] T022 [US1] Implement GET `/chores?date=YYYY-MM-DD` in `backend/src/chores/chores.controller.ts` — validates `date` query param (ISO date format), reads `sortPreference` from JWT user via `UsersService.findById()`, delegates to `ChoresService.findForDate()`

### Tests for User Story 1

- [ ] T023 [P] [US1] Write unit tests for `ChoresService.findForDate()` in `backend/src/chores/chores.service.spec.ts` — test: returns only chores matching the given weekday, applies creation-order sort, applies alphabetical sort, returns empty array when no chores match
- [ ] T024 [P] [US1] Write integration tests for GET /chores?date in `backend/test/chores.e2e-spec.ts` — test: 200 with chores for matching day, empty array for non-matching day, 400 for missing date param, 401 without JWT

### Frontend for User Story 1

- [ ] T025 [P] [US1] Create `components/chores/day-navigator.tsx` — displays current date header (formatted), prev/next arrow buttons; disables the next button when 14 days ahead of today; re-computes the "today" anchor on app foreground via `AppState` listener (handles midnight date transitions); calls `onDateChange(date: string)` callback
- [ ] T026 [P] [US1] Create `components/chores/chore-row.tsx` (display-only, no checkbox yet) — renders chore name with DESIGN.md card styling (white bg, 24pt radius, 6pt teal-light left accent bar, `shadow-card`); minimum 72pt touch target height
- [ ] T027 [US1] Add `useChoresForDate(date: string)` query to `hooks/use-chores.ts` — calls GET `/chores?date=<date>` via `services/api.ts`, returns `ChoreWithCompletion[]`, keeps previous data while re-fetching on date change
- [ ] T028 [US1] Create `components/chores/chore-list.tsx` — renders a `FlatList` of `ChoreRow` items; header contains sort toggle button (creation order ↔ alphabetical) that calls `PATCH /users/me` and re-sorts the local list; shows empty-state text when list is empty
- [ ] T029 [US1] Replace `app/(tabs)/index.tsx` with the daily chore view — `DayNavigator` at top, `ChoreList` below; shows an error banner on network failure (last-cached data remains visible)

**Checkpoint**: US1 independently testable — daily list loads, navigation works, empty state shows, sort toggle updates and persists

---

## Phase 4: User Story 2 — Create a New Chore (Priority: P2)

**Goal**: Signed-in user creates a named chore with one or more recurring weekdays; validation enforced

**Independent Test**: Tap "Add Chore", fill name + select days, save. Navigate to a scheduled day — chore appears. Navigate to an unscheduled day — chore absent.

### Backend for User Story 2

- [ ] T030 [US2] Implement `ChoresService.create(userId, dto)` + POST `/chores` in `backend/src/chores/` — validates `name` (non-empty after trim, ≤100 chars), `recurringDays` (array ≥1 element, valid Weekday values, duplicates stripped); persists via TypeORM; returns created `Chore`

### Tests for User Story 2

- [ ] T031 [P] [US2] Write unit tests for `ChoresService.create()` in `backend/src/chores/chores.service.spec.ts` — test: valid dto creates and returns chore, empty name throws `BadRequestException`, no days throws `BadRequestException`, duplicate days are stripped
- [ ] T032 [P] [US2] Write integration tests for POST /chores in `backend/test/chores.e2e-spec.ts` — test: 201 with created chore, 400 for empty name, 400 for no days, 401 without JWT

### Frontend for User Story 2

- [ ] T033 [US2] Add `useCreateChore()` mutation to `hooks/use-chores.ts` — calls POST `/chores`, invalidates the `useChoresForDate` query cache on success
- [ ] T034 [US2] Build `app/chore/create.tsx` — `TextInput` for chore name (max 100 chars with live character counter), 7 weekday toggle buttons (Mon–Sun using DESIGN.md Cream cards), inline error message below name field when empty, inline error below weekday grid when no days selected, Save button calls `useCreateChore()` and navigates back on success
- [ ] T035 [US2] Add "Add Chore" FAB (floating action button, gold pill shape, DESIGN.md Primary CTA style with `shadow-accent-glow`, minimum 72pt height) to `app/(tabs)/index.tsx`; tapping navigates to `app/chore/create.tsx`

**Checkpoint**: US2 independently testable — full create flow works, validation errors show correctly, chore appears on scheduled days

---

## Phase 5: User Story 4 — Mark Chore as Done & View History (Priority: P2)

**Goal**: Tap checkbox to mark done/undone per day; past days show historical completion state

**Independent Test**: Mark "Laundry" done on Monday. Navigate to Tuesday — Laundry not done. Navigate back to Monday — Laundry shows done. Sign out and back in — state persists.

### Backend for User Story 4

- [ ] T036 [US4] Implement `CompletionsService.upsert(userId, choreId, date, completed)` + PUT `/chores/:id/completions/:date` in `backend/src/completions/` — verifies chore ownership, upserts `ChoreCompletion` on `(choreId, date)` unique constraint; wire `CompletionsModule` into `backend/src/app.module.ts`
- [ ] T037 [US4] Update `ChoresService.findForDate()` in `backend/src/chores/chores.service.ts` to LEFT JOIN `ChoreCompletion` for the queried date and populate `completedOnDate: boolean` on each returned `ChoreWithCompletion`

### Tests for User Story 4

- [ ] T038 [P] [US4] Write unit tests for `CompletionsService.upsert()` in `backend/src/completions/completions.service.spec.ts` — test: upsert creates record when none exists, upsert updates `completed` on existing record, throws `ForbiddenException` when chore belongs to different user
- [ ] T039 [P] [US4] Write integration tests for PUT /chores/:id/completions/:date in `backend/test/completions.e2e-spec.ts` — test: 200 upserts done=true, second call with done=false toggles off, 403 for other user's chore, 404 for unknown chore, 401 without JWT
- [ ] T040 [P] [US4] Update unit tests for `ChoresService.findForDate()` in `backend/src/chores/chores.service.spec.ts` to add: returns `completedOnDate: true` when a ChoreCompletion record exists for the date, `completedOnDate: false` when no record exists

### Frontend for User Story 4

- [ ] T041 [US4] Add `useToggleCompletion(choreId: string, date: string)` mutation to `hooks/use-chores.ts` — calls PUT `/chores/:id/completions/:date` with `{ completed: !current }`, applies optimistic update to the `useChoresForDate` cache before the response returns
- [ ] T042 [US4] Update `components/chores/chore-row.tsx` — add completion checkbox on the left (teal filled when `completedOnDate: true`, unchecked circle when false); single tap on checkbox calls `useToggleCompletion()`; long-press anywhere on the row (excluding checkbox) opens an action sheet with "Edit" and "Delete" options (stubs — navigation wired in US3)

**Checkpoint**: US4 independently testable — checkbox toggles instantly (optimistic), past days show correct history, sign-out/sign-in preserves state

---

## Phase 6: User Story 3 — Edit an Existing Chore (Priority: P3)

**Goal**: Long-press a chore → Edit or Delete; edits apply to all future occurrences

**Independent Test**: Long-press "Laundry", tap Edit, rename to "Laundry (delicates)", remove Thursday, save. Monday still shows it; Thursday does not. Long-press, tap Delete, confirm — gone from all days.

> ⚠️ **H2 decision required before T043**: The spec edge case states completion records are "soft-deleted or retained" when a chore is deleted. T043 implements TypeORM cascade hard-delete which removes `ChoreCompletion` rows. Resolve before implementing: either add `deletedAt` soft-delete to entities (requires updating `data-model.md` and generating a new migration) or accept hard-delete and update the spec edge case.

### Backend for User Story 3

- [ ] T043 [US3] Implement `ChoresService.update(userId, choreId, dto)` + PATCH `/chores/:id` in `backend/src/chores/` — verifies ownership, applies partial name/recurringDays update with same validation rules as create; returns updated `Chore`
- [ ] T044 [US3] Implement `ChoresService.remove(userId, choreId)` + DELETE `/chores/:id` in `backend/src/chores/` — verifies ownership, hard-deletes chore (TypeORM cascade removes associated `ChoreCompletion` rows); returns 204

### Tests for User Story 3

- [ ] T045 [P] [US3] Write unit tests for `ChoresService.update()` and `remove()` in `backend/src/chores/chores.service.spec.ts` — test: update applies name change, update applies day change, update throws on empty name, update throws on no days, update throws `ForbiddenException` for wrong user, remove deletes chore, remove throws `ForbiddenException` for wrong user
- [ ] T046 [P] [US3] Write integration tests for PATCH /chores/:id and DELETE /chores/:id in `backend/test/chores.e2e-spec.ts` — test: PATCH 200 with updated chore, PATCH 400 on validation failure, PATCH 403 for wrong user, DELETE 204, DELETE 403 for wrong user, both return 401 without JWT

### Frontend for User Story 3

- [ ] T047 [P] [US3] Add `useUpdateChore()` and `useDeleteChore()` mutations to `hooks/use-chores.ts` — call PATCH and DELETE endpoints respectively; invalidate `useChoresForDate` cache on success
- [ ] T048 [P] [US3] Build `app/chore/[id]/edit.tsx` — pre-populated form identical in layout to create screen; name and weekday state seeded from the cached chore via `useChoresForDate`; Save calls `useUpdateChore()` and navigates back; coral "Delete" button at bottom shows `Alert.alert` confirmation before calling `useDeleteChore()` and navigating back
- [ ] T049 [US3] Wire long-press action sheet in `components/chores/chore-row.tsx` — "Edit" option navigates to `app/chore/[id]/edit.tsx` with the chore id; "Delete" option shows confirmation alert then calls `useDeleteChore()` directly from the list (for quick delete without opening edit screen)

**Checkpoint**: All user stories independently testable — full CRUD + completion cycle works end to end; all backend unit and integration tests pass

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Loading states, network resilience, type safety, lint, end-to-end validation

- [ ] T050 [P] Add loading skeleton rows to `app/(tabs)/index.tsx`, `app/chore/create.tsx`, and `app/chore/[id]/edit.tsx` — animated placeholder rows (opacity pulse) using DESIGN.md Cream (#FFF8E7) and Primary BG (#E8F6F5) colors while data is fetching
- [ ] T051 Add network error banner to `components/chores/chore-list.tsx` — displayed when `useChoresForDate()` is in error state; last-cached list remains visible beneath the banner
- [ ] T052 [P] Run `npx tsc --noEmit` at repo root (frontend) and `cd backend && npx tsc --noEmit`; resolve all type errors before closing
- [ ] T053 [P] Run `npm run lint` at repo root and `cd backend && npm run lint`; resolve all lint errors before closing
- [ ] T054 Run the quickstart.md validation checklist end-to-end; verify all 10 items pass

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately; T003, T004, T005 parallel
- **Foundational (Phase 2)**: Requires Phase 1 complete — BLOCKS all user stories
  - T007, T008 parallel (different entity files)
  - T009 after T007+T008 (references both)
  - T010 after T007+T008+T009 (migration covers all)
  - T011 after T010 (needs User table live)
  - T012 parallel with T013 (different test files)
  - T014 after T011 (UsersService needs Auth types)
  - T015 parallel with T016 (different test files)
  - T017 after T011+T014
  - T018, T019 parallel (different files, no shared state)
  - T020 after T019
- **Phase 3 (US1)**: Requires Foundational complete
  - T021 before T022 (service before controller)
  - T023, T024 parallel (different files); T025, T026 parallel (different files)
  - T027 after T021+T022 (hook calls the endpoint)
  - T028 after T027 (list uses the hook)
  - T029 after T025+T028 (screen uses both)
  - T023, T024 parallel with T021 (frontend components don't need backend running)
- **Phase 4 (US2)**: Requires Foundational; T030 before T031+T032+T033; T033 before T034; T034 before T035
- **Phase 5 (US4)**: Requires Phase 3 frontend complete (ChoreRow must exist for T042)
  - T036 before T037; T038, T039, T040 parallel; T041 before T042
- **Phase 6 (US3)**: Requires Foundational for backend; requires Phase 3 frontend for T048+T049
  - T043 before T044; T045, T046 parallel; T047, T048 parallel; T049 after T047+T048
- **Polish (Phase 7)**: Requires all story phases complete; T050, T052, T053 parallel

### User Story Independence

| Story | Starts after | Frontend dependency |
|-------|-------------|---------------------|
| US1 (P1) | Foundational | None |
| US2 (P2) | Foundational | None (backend tasks); US1 frontend for FAB placement |
| US4 (P2) | Foundational | US1 frontend (ChoreRow must exist) |
| US3 (P3) | Foundational | US1 frontend (ChoreRow long-press) |

---

## Parallel Opportunities

### Phase 1
```
T003 — shared/types/*
T004 — tsconfig path aliases
T005 — constants/theme.ts
```

### Phase 2 (entity creation + test infrastructure)
```
T007 — user.entity.ts          T008 — chore.entity.ts
T012 — auth.service.spec.ts    T013 — auth.e2e-spec.ts
T015 — users.service.spec.ts   T016 — users.e2e-spec.ts
T018 — services/api.ts         T019 — hooks/use-auth.ts
```

### Phase 3 (US1 — front + back parallel)
```
T023 — day-navigator.tsx    T024 — chore-row.tsx
T025 — chore-row.tsx        T026 — (after T027)
T023 — unit tests           T024 — integration tests
```

### Phase 6 (US3 — all parallel)
```
T045 — chores.service.spec.ts   T046 — chores.e2e-spec.ts
T047 — use-chores.ts mutations  T048 — app/chore/[id]/edit.tsx
```

---

## Implementation Strategy

### MVP First (US1 only — T001–T029)

1. Phase 1: Setup (T001–T005)
2. Phase 2: Foundational (T006–T020)
3. Phase 3: User Story 1 (T021–T029)
4. **STOP and VALIDATE**: all Phase 2–3 tests pass; seed chore data via API, confirm list + navigation on device
5. Deploy to simulator/device for real-world validation

### Incremental Delivery

1. Setup + Foundational → auth works, DB schema live, all foundational tests pass
2. US1 → daily chore list MVP (T021–T029)
3. US2 → chore creation with validation (T030–T035)
4. US4 → completion tracking (T036–T042)
5. US3 → edit + delete (T043–T049)
6. Polish → production-ready (T050–T054)

---

## Notes

- `[P]` tasks operate on different files — safe to run in parallel
- Each story phase ends with an independently testable checkpoint
- **H2 decision** (T043 note): Resolve cascade-delete vs. soft-retain before implementing T043
- Completion checkbox (US4/T042) and long-press menu (US3/T049) both modify `chore-row.tsx` — implement in order (T042 first, T049 second) to avoid merge conflicts
- All unit tests use Jest + NestJS `Test.createTestingModule`; all integration tests use `@nestjs/testing` + Supertest against a test database
- Sort preference backend write happens on toggle (T028); no debounce required for this interaction volume
