# Tasks: Chore Groups

**Input**: Design documents from `specs/005-chore-groups/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/api.md ✅

**Organization**: Tasks grouped by user story — each story is independently implementable and testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on in-progress tasks)
- **[Story]**: Which user story this task belongs to (US1–US4)

---

## Phase 1: Setup (Shared Types)

**Purpose**: Update the shared type layer first — both backend and mobile depend on it.

- [x] T001 [P] Create `shared/types/group.ts` with `Group`, `CreateGroupDto`, `UpdateGroupDto` interfaces (see data-model.md)
- [x] T002 [P] Update `shared/types/chore.ts`: add `groupId: string | null` to `ChoreWithCompletion`; add optional `groupId?: string | null` to `CreateChoreDto` and `UpdateChoreDto`

---

## Phase 2: Foundational (Backend Infrastructure)

**Purpose**: Core DB schema and NestJS module skeleton — blocks all backend user story work.

**⚠️ CRITICAL**: No backend user story work can begin until T003–T008 are complete.

- [x] T003 Create `backend/src/groups/group.entity.ts` with `id`, `userId`, `name`, `displayOrder`, `createdAt`, `updatedAt`; apply `@Unique(['userId', 'name'])` and `@ManyToOne(() => User)` with `onDelete: 'CASCADE'`
- [x] T004 Update `backend/src/chores/chore.entity.ts`: add nullable `groupId` column and `@ManyToOne(() => Group, { nullable: true, onDelete: 'SET NULL' })` relation
- [x] T005 Create `backend/src/migrations/1778287728395-AddChoreGroups.ts`: create `groups` table; add nullable `group_id` FK column to `chores`; add `UQ_group_user_name` compound unique index (see data-model.md migration plan)
- [x] T006 Create `backend/src/groups/groups.module.ts`: register `Group` entity with TypeORM, provide `GroupsService`, export `GroupsService`
- [x] T007 Register `GroupsModule` in `backend/src/app.module.ts` and import it into `backend/src/chores/chores.module.ts` (so `ChoresService` can inject `GroupsService` for groupId validation)
- [ ] T008 Run migration: `npm run migration:run` inside `backend/` and verify schema in DB

**Checkpoint**: `groups` table exists, `chores.group_id` column exists, `GroupsModule` is wired up.

---

## Phase 3: User Story 1 — Create a Group (Priority: P1) 🎯 MVP

**Goal**: User can create a named group and see it appear as an empty section on the chore list, pinned below the personal section.

**Independent Test**: Create a group via `POST /groups`; call `GET /groups`; verify the group appears on the chore list home screen as a new empty section header.

### Backend — US1

- [x] T009 Implement `GroupsService` in `backend/src/groups/groups.service.ts`: `findAll(userId)` ordered by `displayOrder`; `create(userId, dto)` with displayOrder MAX+1 logic and duplicate-name `ConflictException` (see research.md Decision 2 and Decision 4)
- [x] T010 [P] Write unit tests for `GroupsService.findAll` and `GroupsService.create` in `backend/src/groups/groups.service.spec.ts` (mock `GroupsRepository`; cover success, duplicate name → 409, empty name → validation)
- [x] T011 [P] Implement `GroupsController` in `backend/src/groups/groups.controller.ts`: `GET /groups` → `findAll`; `POST /groups` → `create` (JWT-guarded, use `@Request() req` pattern matching `chores.controller.ts`)
- [x] T012 [P] Write integration tests for `GET /groups` and `POST /groups` in `backend/src/groups/groups.controller.spec.ts` (cover 200 list, 201 create, 400 validation, 409 duplicate, 401 unauth)

### Mobile — US1

- [x] T013 [P] Create `mobile/hooks/use-groups.ts`: `useGroups()` query + `useCreateGroup()` mutation (TanStack Query, following `use-chores.ts` pattern; invalidate `['groups']` on create)
- [x] T014 [P] Create `mobile/components/chores/group-header.tsx`: non-interactive header showing group name and chore count; styled using `Colors`, `Spacing`, `FontSize`, `Radius` from `mobile/constants/theme.ts`; minimum 44pt touch target
- [x] T015 Create `mobile/components/chores/group-section.tsx`: renders `GroupHeader` + `FlatList` of `ChoreRow` items; accepts `group: Group`, `chores: ChoreWithCompletion[]`, `date: string` props; collapsed prop defaults to `false` (collapse logic added in US3)
- [x] T016 Update `mobile/components/chores/chore-list.tsx`: fetch groups via `useGroups()`; render personal section (pinned top, chores where `groupId === null`) followed by one `GroupSection` per group; add "New Group" `TouchableOpacity` button in the header area
- [x] T017 Create `mobile/app/group/create.tsx`: screen with a name input (max 50 chars), submit button calling `useCreateGroup`; navigate back on success; show error toast on 409 duplicate or 400 validation

**Checkpoint**: `POST /groups` works; groups appear in chore list; "New Group" button opens create screen.

---

## Phase 4: User Story 2 — Assign a Chore to a Group (Priority: P2)

**Goal**: User can select a group when creating or editing a chore; the chore appears under the correct group section in the list.

**Independent Test**: Create a group, create a chore assigned to that group, verify the chore appears under that group's section (not in personal). Edit the chore and change its group; verify it moves.

### Backend — US2

- [x] T018 Update `GroupsService` in `backend/src/groups/groups.service.ts`: add `findOneByUser(userId, groupId)` helper used for ownership validation
- [x] T019 Update `ChoresService` in `backend/src/chores/chores.service.ts`: inject `GroupsService`; in `create` and `update`, if `groupId` is provided, call `findOneByUser` and throw `BadRequestException('Group not found.')` if not owned by the user; persist `groupId` on the chore; `findForDate` must `SELECT` and return `groupId`
- [x] T020 [P] Write unit tests for the updated `ChoresService` in `backend/src/chores/chores.service.spec.ts`: cover create-with-group, update-to-group, update-to-null (move to personal), invalid groupId → 400

### Mobile — US2

- [x] T021 [P] Add `useUpdateGroup` stub to `mobile/hooks/use-groups.ts` (needed later in US4 but groupId update on chore uses `useUpdateChore` already in `use-chores.ts` — verify `updateChoreDto.groupId` flows through; no new hook needed)
- [x] T022 [P] Add group picker UI to `mobile/app/chore/create.tsx`: a pressable row showing the selected group name (defaulting to "Personal"); tapping opens a modal/bottom sheet listing all groups plus "Personal"; selecting updates the `groupId` field in the chore payload
- [x] T023 [P] Add group picker UI to `mobile/app/chore/[id]/edit.tsx`: same pattern as T022; pre-select the chore's current `groupId` (or "Personal" if null)

**Checkpoint**: Creating/editing a chore with a group works; chores appear in the correct section; setting group to "Personal" moves chore to the personal section.

---

## Phase 5: User Story 3 — Collapse and Expand Groups (Priority: P2)

**Goal**: User can tap a group header to collapse/expand its chore list; state persists across sessions.

**Independent Test**: Collapse a group; reload the app; verify the group remains collapsed. Expand it; verify chores reappear within 300ms.

### Mobile — US3

- [x] T024 Create `mobile/services/groups-storage.ts`: `getCollapseState(): Promise<Record<string, boolean>>`; `setGroupCollapsed(groupId, collapsed): Promise<void>`; uses `@react-native-async-storage/async-storage` with key `group_collapse_state` (see quickstart.md pattern)
- [x] T025 Update `mobile/components/chores/group-section.tsx`: import `groups-storage`; load initial collapse state for this group on mount (`useEffect`); toggle collapse on header press using `Animated.timing` or `LayoutAnimation` (react-native-reanimated); persist new state via `setGroupCollapsed`; hide/show chore list based on collapsed state
- [x] T026 Update `mobile/components/chores/group-header.tsx`: accept `collapsed: boolean` and `onToggle: () => void` props; render a chevron icon (↓/→) indicating state; remain accessible (`accessibilityLabel`, `accessibilityState.expanded`)

**Checkpoint**: Groups collapse and expand with animation; state survives app restart; chevron reflects current state.

---

## Phase 6: User Story 4 — Delete or Rename a Group (Priority: P3)

**Goal**: User can swipe left on a group header to reveal Rename and Delete actions; renaming updates everywhere; deleting moves chores to personal.

**Independent Test**: Swipe a group header; tap Rename and save a new name; verify the name updates in the header and in the chore create/edit group picker. Swipe and Delete; verify the group disappears and its chores appear in the personal section.

### Backend — US4

- [x] T027 Add `rename(userId, groupId, dto)` and `remove(userId, groupId)` to `GroupsService` in `backend/src/groups/groups.service.ts`: `rename` throws `NotFoundException` if not found, `ConflictException` on duplicate name; `remove` deletes — DB `ON DELETE SET NULL` handles chore nullification automatically
- [x] T028 [P] Add `PATCH /groups/:id` and `DELETE /groups/:id` to `GroupsController` in `backend/src/groups/groups.controller.ts`
- [x] T029 [P] Write unit tests for `rename` and `remove` in `backend/src/groups/groups.service.spec.ts` (cover success, not-found → 404, duplicate rename → 409)
- [x] T030 [P] Write integration tests for `PATCH /groups/:id` and `DELETE /groups/:id` in `backend/src/groups/groups.controller.spec.ts` (cover 200 rename, 204 delete, 404 not owned, 409 duplicate name, 401 unauth)

### Mobile — US4

- [x] T031 Add `useUpdateGroup()` and `useDeleteGroup()` mutations to `mobile/hooks/use-groups.ts`: both invalidate `['groups']` on success; `useDeleteGroup` also invalidates `['chores']` (chores move to personal section)
- [x] T032 Update `mobile/components/chores/group-header.tsx`: wrap with `Swipeable` from `react-native-gesture-handler`; right-side actions reveal "Rename" (teal) and "Delete" (coral) buttons (styled per `DESIGN.md`); "Rename" opens an `Alert.prompt` or inline input pre-filled with current name calling `useUpdateGroup`; "Delete" shows a confirmation `Alert` then calls `useDeleteGroup`

**Checkpoint**: All acceptance scenarios from spec.md US4 pass; chores from a deleted group appear in personal section immediately.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T033 [P] Run `npx tsc --noEmit` in `mobile/` and `cd backend && npx tsc --noEmit`; fix all type errors
- [x] T034 [P] Run `npm test` in `backend/`; confirm all new and updated specs pass; confirm no regressions in existing chores/auth tests
- [ ] T035 Manually verify all acceptance scenarios from `specs/005-chore-groups/spec.md` on device/simulator; check collapse ≤300ms (SC-003), create group ≤30s (SC-001), state persists on restart (SC-005)

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Shared Types)       → No dependencies — start immediately
Phase 2 (Foundational)       → Requires Phase 1 — BLOCKS all backend work
Phase 3 (US1)                → Requires Phase 2
Phase 4 (US2)                → Requires Phase 3 (needs groups to exist)
Phase 5 (US3)                → Requires Phase 3 (needs group sections in UI)
Phase 6 (US4)                → Requires Phase 3 (needs GroupHeader)
Phase 7 (Polish)             → Requires all previous phases
```

### User Story Dependencies

- **US1 (P1)**: Depends on Foundation — no user story dependencies
- **US2 (P2)**: Depends on US1 (needs groups to assign to)
- **US3 (P2)**: Depends on US1 (needs group sections to collapse); **independent of US2**
- **US4 (P3)**: Depends on US1 (needs groups to rename/delete); **independent of US2/US3**

US2, US3, and US4 can all run in parallel once US1 is complete.

### Within Each Phase

- Backend service before controller
- Unit tests can be written in parallel with implementation (different files)
- Shared type changes (Phase 1) must land before any consumer

---

## Parallel Examples

### Phase 3 (US1) — Backend + Mobile in parallel once T008 done:
```
T009 GroupsService create/list   ←→  T013 useGroups hook
T011 GroupsController GET+POST   ←→  T014 GroupHeader component
T010 GroupsService unit tests    ←→  T015 GroupSection component
T012 Controller integration      ←→  T016 ChoreList update
```

### After Phase 3 completes — US2, US3, US4 in parallel:
```
Phase 4 (US2): T018 → T019 → T020 / T022 / T023
Phase 5 (US3): T024 → T025 → T026
Phase 6 (US4): T027 → T028 / T029 / T030 → T031 → T032
```

---

## Implementation Strategy

### MVP (User Story 1 Only — Phases 1–3)

1. Complete Phase 1: Shared types
2. Complete Phase 2: DB migration + GroupsModule
3. Complete Phase 3: GroupsService + controller + mobile screens
4. **STOP and VALIDATE**: Can create groups, see them in the chore list
5. Total tasks: T001–T017 (17 tasks)

### Incremental Delivery

1. **MVP**: Phases 1–3 → Groups visible in chore list (empty sections)
2. **+US2**: Phase 4 → Chores can be assigned to groups
3. **+US3**: Phase 5 → Groups are collapsible with persistence
4. **+US4**: Phase 6 → Rename and delete groups via swipe
5. **Polish**: Phase 7 → Type-check, test run, manual verification

---

## Notes

- Total tasks: **35** (T001–T035)
- Constitution requires unit tests for all service-layer functions and integration tests for all API endpoints — test tasks (T010, T012, T020, T029, T030) are **required**, not optional
- `[P]` tasks touch different files and have no dependencies on other in-progress tasks in the same batch
- Each user story phase ends with a testable checkpoint that delivers standalone value
- The `GroupHeader` component evolves across US1 (display) → US3 (collapse) → US4 (swipe): implement it incrementally rather than up-front
