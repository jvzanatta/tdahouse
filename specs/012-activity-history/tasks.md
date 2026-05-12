# Tasks: Activity History

**Input**: Design documents from `specs/012-activity-history/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/api.md ✅ quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no unresolved dependencies)
- **[Story]**: Which user story this task belongs to (US1–US2)
- Exact file paths included in every description

---

## Phase 1: Setup

**Purpose**: Add shared types needed by both backend and mobile before any implementation begins.

- [X] T001 Add `shared/types/history.ts`: export `HistoryEntry { id, choreName, completedBy, date, createdAt }`, `HistoryPage { items: HistoryEntry[], nextCursor: string | null }`, `HistoryQueryDto { cursor?: string, limit?: number }` interfaces

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema migration and service write-path update that MUST be complete before any user story work can begin.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T002 Update `backend/src/completions/chore-completion.entity.ts`: add `@Column({ nullable: true, type: 'varchar', length: 100 }) choreName!: string | null`, `@Column({ nullable: true, type: 'varchar', length: 100 }) completerName!: string | null`, `@CreateDateColumn() createdAt!: Date`; change `choreId` to `string | null`; change `@ManyToOne(() => Chore, ..., { onDelete: 'CASCADE' })` to `onDelete: 'SET NULL'`; remove `@Unique(['choreId', 'date'])` class decorator (replaced by partial index in migration)
- [X] T003 [P] Update `backend/src/completions/completions.module.ts`: add `User` entity to the `TypeOrmModule.forFeature([...])` array so `Repository<User>` can be injected into `CompletionsService`
- [X] T004 [P] Generate TypeORM migration: run `npm run migration:generate -- src/migrations/AddHistorySnapshots` in `backend/`; review the generated file in `backend/src/migrations/`; manually verify (or patch) it includes: (1) ADD COLUMN choreName VARCHAR(100) nullable, (2) ADD COLUMN completerName VARCHAR(100) nullable, (3) ADD COLUMN createdAt TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), (4) best-effort UPDATE backfill joining chores + users, (5) ALTER COLUMN choreId DROP NOT NULL, (6) DROP old unique constraint on (choreId, date), (7) CREATE UNIQUE INDEX … WHERE choreId IS NOT NULL, (8) re-add choreId FK with ON DELETE SET NULL
- [X] T005 Apply migration: run `npm run migration:run` in `backend/`; confirm the migration completes without errors
- [X] T006 Update `backend/src/completions/completions.service.ts` `upsert()`: inject `@InjectRepository(User) private readonly usersRepo: Repository<User>`; in the INSERT branch (when `!existing`), fetch the User by `userId` and set `record.choreName = chore.name` and `record.completerName = user?.displayName ?? user?.email ?? null` before calling `this.completionsRepo.save(record)`

**Checkpoint**: Schema updated with snapshot columns; every new completion now stores choreName and completerName at write time.

---

## Phase 3: User Story 1 — View Completion History (Priority: P1) 🎯 MVP

**Goal**: A user opens the History tab and sees a reverse-chronological list of completions (their own + housemates' group chores), grouped by date with date separator labels, an empty state when nothing exists, and a Profile/Sign-Out accessible via a header icon on the Home tab.

**Independent Test**: Mark a chore complete as User A → mark a group chore complete as User B → open History tab as User A → verify both completions appear with the correct completer names and a date separator between different days; tap profile icon → verify Profile screen with Sign Out.

### Backend — Service & Controller

- [X] T007 [US1] Add `getHistory(userId: string, cursor?: string, limit = 20): Promise<HistoryPage>` to `backend/src/completions/completions.service.ts`: decode cursor from `Buffer.from(cursor, 'base64').toString()` as JSON `{createdAt, id}`; build a TypeORM QueryBuilder on `ChoreCompletion` with LEFT JOIN to `chores` (alias `c`) and LEFT JOIN to `user_group` (alias `ug`, condition `ug.groupId = c.groupId AND ug.userId = :userId`); WHERE clause: `(cc.userId = :userId) OR (c.groupId IS NOT NULL AND ug.id IS NOT NULL)`; if cursor present add `AND (cc.createdAt, cc.id) < (:cursorCreatedAt, :cursorId)`; ORDER BY `cc.createdAt DESC, cc.id DESC`; LIMIT `limit + 1`; derive `nextCursor` (base64 JSON of last item's createdAt+id) when count > limit; map rows to `HistoryEntry[]` using `choreName ?? 'Unknown chore'` and `completerName ?? 'Unknown'`; return `HistoryPage`
- [X] T008 [US1] Add `@Get('history') getHistory(@Request() req, @Query('cursor') cursor?: string, @Query('limit') limitStr?: string): Promise<HistoryPage>` to `backend/src/completions/completions.controller.ts`: parse `limit = Math.min(Math.max(parseInt(limitStr ?? '20', 10) || 20, 1), 50)`; call `this.completionsService.getHistory(req.user.sub, cursor, limit)`; endpoint is protected by default JwtAuthGuard

### Mobile — Service, Hook & Components

- [X] T009 [P] [US1] Create `mobile/services/history.ts`: export `fetchHistoryPage(cursor?: string, limit?: number): Promise<HistoryPage>` that calls `api.get<HistoryPage>('/completions/history', { params: { cursor, limit } })` and returns the data; import `HistoryPage` from `@shared/history`
- [X] T010 [P] [US1] Create `mobile/components/history/date-separator.tsx`: accepts `date: string` (YYYY-MM-DD); computes label as "Today", "Yesterday", or `new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })`; renders a row with the label using `Colors.textMid`, `FontSize.caption`, `FontWeight.bold`, `Spacing.sm` padding from design tokens; `backgroundColor: Colors.surfaceBase`
- [X] T011 [P] [US1] Create `mobile/components/history/history-item.tsx`: accepts `item: HistoryEntry`; renders `choreName` (bold, `Colors.textDark`, `FontSize.body`) on one line and `completedBy` + formatted time (`new Date(item.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })`) in a subdued row (`Colors.textMid`, `FontSize.caption`); card-style with `Colors.surfaceCard` background, `Spacing.sm` padding, `Radius.md` border radius, `Shadows.sm`
- [X] T012 [US1] Create `mobile/hooks/use-history.ts`: export `useActivityHistory()` returning `useInfiniteQuery({ queryKey: ['activity-history'], queryFn: ({ pageParam }) => fetchHistoryPage(pageParam as string | undefined), getNextPageParam: (lastPage: HistoryPage) => lastPage.nextCursor ?? undefined, initialPageParam: undefined })`; import `fetchHistoryPage` from `../services/history` (depends on T009)
- [X] T013 [US1] Create `mobile/components/history/history-list.tsx`: accepts `{ pages: HistoryPage[], onEndReached: () => void, isFetchingNextPage: boolean, hasNextPage: boolean, isLoading: boolean }`; build a flat array from pages interleaving `{ type: 'separator', date }` items between day boundaries (compare `item.date` with previous item's `date`); render via `FlatList` with `keyExtractor`; show empty-state `<Text>` ("No activity yet") when pages have zero items and not loading; show skeleton rows when `isLoading && !pages.length`; pass `onEndReached` and `onEndReachedThreshold={0.3}` (depends on T010, T011)
- [X] T014 [US1] Create `mobile/app/(tabs)/history.tsx`: call `useActivityHistory()`; destructure `data`, `isLoading`, `fetchNextPage`, `hasNextPage`, `isFetchingNextPage`; pass `pages = data?.pages ?? []` and all pagination props to `<HistoryList />`; wrap in `<View style={{ flex: 1, backgroundColor: Colors.surfaceBase }}>`; add screen title "Activity" via `<Text>` header (depends on T012, T013)
- [X] T015 [P] [US1] Repurpose Profile tab: delete `mobile/app/(tabs)/explore.tsx`; create `mobile/app/profile.tsx` as a Stack screen — copy the existing Profile UI (displayName, email, Sign Out button using `useCurrentUser`, `useLogout`) from explore.tsx into the new file; add `options={{ headerShown: true, title: 'Profile' }}`
- [X] T016 [P] [US1] Update `mobile/app/(tabs)/_layout.tsx`: change the `<Tabs.Screen name="explore" ...>` entry to `<Tabs.Screen name="history" options={{ title: 'Activity', tabBarIcon: ({ color }) => <IconSymbol size={28} name="list.bullet" color={color} /> }} />`
- [X] T017 [P] [US1] Update `mobile/app/_layout.tsx`: add `<Stack.Screen name="profile" options={{ title: 'Profile', headerBackTitle: 'Back' }} />` to the Stack inside `RootLayout`
- [X] T018 [P] [US1] Update `mobile/app/(tabs)/index.tsx`: import `useRouter` (already imported); add a `TouchableOpacity` in the top-left of the Home screen (absolute position, `top: Spacing.sm, left: Spacing.sm`) with a person-circle icon (`Ionicons name="person-circle-outline"`, size 28, `Colors.textMid`) that calls `router.push('/profile')`

**Checkpoint**: User Story 1 fully functional — History tab shows completions, date separators, empty state; Profile accessible from Home header.

---

## Phase 4: User Story 2 — Infinite Scroll Pagination (Priority: P2)

**Goal**: When the user scrolls to the bottom of the loaded completions, the next page loads automatically and is appended to the list. When all pages are loaded, no further requests fire. On network error, a retry prompt appears.

**Independent Test**: Seed > 20 completions → open History tab → scroll to bottom → verify older entries append without button tap → verify loading indicator disappears after last page → verify error prompt on network failure.

- [X] T019 [US2] Update `mobile/components/history/history-list.tsx`: add `ListFooterComponent` to FlatList — render `<ActivityIndicator>` when `isFetchingNextPage && hasNextPage`; render a "Could not load more — tap to retry" `TouchableOpacity` (calls `onEndReached`) when fetch error occurs; render nothing when `!hasNextPage && !isFetchingNextPage`; ensure `onEndReached` is not called when `!hasNextPage` or `isFetchingNextPage` to prevent redundant requests
- [X] T020 [US2] Update `mobile/app/(tabs)/history.tsx`: add `isFetchingNextPage` and error state from `useActivityHistory()` return; also destructure `isError` and `refetch`; pass them to `HistoryList`

**Checkpoint**: User Story 2 fully functional — infinite scroll appends pages; stops at end; graceful error + retry.

---

## Phase 5: Polish & Cleanup

**Purpose**: Type safety validation, test coverage for the new endpoint, and end-to-end smoke test.

- [X] T021 [P] Add integration tests for `GET /completions/history` in `backend/src/completions/completions.controller.spec.ts`: mock `CompletionsService.getHistory`; test: valid JWT → 200 with `HistoryPage`; no auth → 401; cursor and limit query params forwarded to service; limit clamped to 1–50
- [X] T022 [P] Run `tsc --noEmit` in `backend/` and mobile root (`npx tsc --noEmit`); fix any TypeScript errors introduced by new fields, nullable choreId, or new shared types
- [ ] T023 Run quickstart.md validation scenarios 1–9 (manual, requires device/simulator): empty state (S1), single completion (S2), date separators (S3), group housemate visibility (S4), infinite scroll (S5), end-of-list detection (S6), deleted-chore name preservation (S7), profile header icon (S8), network error retry (S9)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1; T003 and T004 can run in parallel after T002; T005 must follow T004; T006 must follow T002+T003 — BLOCKS all user story phases
- **Phase 3 (US1)**: Requires Phase 2 complete; backend tasks (T007–T008) and mobile tasks (T009–T018) can run in parallel within the phase
- **Phase 4 (US2)**: Requires Phase 3 complete (needs the list component and hook from US1)
- **Phase 5 (Polish)**: Requires Phases 3–4 complete

### Within Phase 3 (US1)

- T009, T010, T011 can run in parallel (different files)
- T012 depends on T009
- T013 depends on T010 + T011
- T014 depends on T012 + T013
- T015, T016, T017, T018 can run in parallel with each other and with T014 (different files)
- T007 depends on T001 (HistoryPage type) + Phase 2 complete
- T008 depends on T007

### Within Phase 4 (US2)

- T019 depends on T013 (extends history-list.tsx)
- T020 depends on T019 (extends history.tsx)

---

## Parallel Opportunities

```bash
# Phase 2 — run in parallel after T002:
T003  Update backend/src/completions/completions.module.ts
T004  Generate migration AddHistorySnapshots

# Phase 3 — mobile components in parallel:
T009  Create mobile/services/history.ts
T010  Create mobile/components/history/date-separator.tsx
T011  Create mobile/components/history/history-item.tsx

# Phase 3 — navigation/layout changes in parallel after T014+T015:
T015  Create mobile/app/profile.tsx + delete explore.tsx
T016  Update mobile/app/(tabs)/_layout.tsx
T017  Update mobile/app/_layout.tsx
T018  Update mobile/app/(tabs)/index.tsx

# Phase 5 — in parallel:
T021  Integration tests (controller.spec.ts)
T022  tsc --noEmit type checks
```

---

## Implementation Strategy

### MVP (User Story 1 Only)

1. Complete Phase 1: Setup (T001)
2. Complete Phase 2: Foundational (T002–T006)
3. Complete Phase 3: US1 backend (T007–T008) → mobile service+hook+components (T009–T013) → screen+nav (T014–T018)
4. **STOP and VALIDATE**: History tab functional, date separators working, profile icon accessible
5. Ship MVP if needed — single-page history is already useful before infinite scroll (US2) ships

### Incremental Delivery

1. Phase 1 + 2 → Foundation (schema + snapshots)
2. Phase 3 → View History (P1 MVP)
3. Phase 4 → Infinite Scroll
4. Phase 5 → Polish + validation

---

## Notes

- `[P]` tasks touch different files and have no pending dependencies — safe to run concurrently
- The migration (T004) generates a file that must be manually reviewed — `migration:generate` infers schema diffs from entity decorators but may not produce the exact partial-index or SET NULL FK syntax; patch if needed before running T005
- `choreName` and `completerName` on existing rows will be NULL after migration (best-effort backfill in the migration UPDATE applies to rows whose chore/user still exists); the display layer should fall back to `'Unknown chore'` / `'Unknown'` for null values
- The `@Unique(['choreId', 'date'])` TypeORM decorator on the entity MUST be removed (T002) before generating the migration — otherwise TypeORM will try to re-create the old constraint
- `explore.tsx` (Profile tab) is deleted in T015; the route name `explore` is removed from `_layout.tsx` in T016 — ensure both happen before testing the tab bar
- Apple Sign-in testing requires a real iOS device; all other quickstart scenarios work in Simulator
