---
description: "Task list for Swipeable Component Replacement"
---

# Tasks: Swipeable Component Replacement

**Input**: Design documents from `/specs/009-swipeable-replacement/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup

**Purpose**: Confirm the migration target and verify no additional usages exist before touching code.

- [x] T001 Audit all usages of `Swipeable` from `react-native-gesture-handler` across the mobile codebase (`grep -r "Swipeable" mobile/`) and confirm `mobile/components/chores/group-header.tsx` is the only file affected
- [x] T002 Verify `react-native-gesture-handler` version in `mobile/package.json` supports `ReanimatedSwipeable` (requires ≥ 2.14.0 — confirmed ~2.28.0)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: No foundational infrastructure changes are required for this migration — the necessary libraries (`react-native-gesture-handler` and `react-native-reanimated`) are already installed. This phase is intentionally minimal.

**⚠️ CRITICAL**: Complete Phase 1 confirmation before proceeding.

- [x] T003 Run `npx tsc --noEmit` from `mobile/` to capture any pre-existing TypeScript errors as a baseline before making changes

**Checkpoint**: Baseline established — user story implementation can begin.

---

## Phase 3: User Story 1 — Swipe Actions Remain Fully Functional (Priority: P1) 🎯 MVP

**Goal**: Replace the deprecated `Swipeable` component with `ReanimatedSwipeable` in `mobile/components/chores/group-header.tsx`, preserving all three swipe actions (Invite, Rename, Delete).

**Independent Test**: Run the app (`npx expo start`), navigate to the home screen, swipe left on a group header, and confirm all three action buttons (Invite, Rename, Delete) appear and their handlers execute correctly.

### Implementation for User Story 1

- [x] T004 [US1] Update import in `mobile/components/chores/group-header.tsx`: replace `import { Swipeable } from 'react-native-gesture-handler'` with `import ReanimatedSwipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'` and add `import { type SharedValue } from 'react-native-reanimated'`
- [x] T005 [US1] Update ref type in `mobile/components/chores/group-header.tsx`: change `useRef<Swipeable>(null)` to `useRef<SwipeableMethods>(null)` (line ~37)
- [x] T006 [US1] Update `renderRightActions` signature in `mobile/components/chores/group-header.tsx`: add `(_progress: SharedValue<number>, _drag: SharedValue<number>)` parameters (function body and returned JSX remain unchanged)
- [x] T007 [US1] Replace `<Swipeable` JSX element with `<ReanimatedSwipeable` (and its closing tag) in `mobile/components/chores/group-header.tsx`
- [x] T008 [US1] Run `npx tsc --noEmit` from `mobile/` and confirm zero TypeScript errors introduced by the migration

**Checkpoint**: User Story 1 is complete when the app runs, swipe actions appear, and `tsc` reports no errors.

---

## Phase 4: User Story 2 — Consistent Visual Appearance (Priority: P2)

**Goal**: Verify that swipe animations, colors, spacing, and snap-back behaviour are visually identical to the previous implementation on both iOS and Android.

**Independent Test**: Run the app on a simulator/device, perform swipe gestures on group headers (partial swipe → release, full swipe → tap action), and confirm smooth animations, correct colours, and proper snap-back.

### Implementation for User Story 2

- [ ] T009 [US2] Manually test swipe-to-reveal on iOS simulator: open app, swipe a group header fully left, verify all three action buttons render with correct colours (`Colors.skyBlue`, `Colors.primary`, `Colors.coral`) and spacing matching `styles.actions` in `mobile/components/chores/group-header.tsx`
- [ ] T010 [US2] Manually test partial swipe and release on iOS simulator: swipe partway and release — confirm smooth snap-back animation with no jank or flicker
- [ ] T011 [US2] Manually test the same scenarios on Android emulator (or device) and confirm equivalent visual behaviour

**Checkpoint**: User Story 2 is complete when animations are smooth and action colours/spacing are correct on both platforms.

---

## Phase 5: User Story 3 — No Regression in Existing Screens (Priority: P3)

**Goal**: Add a smoke test for `GroupHeader` to catch future regressions, and confirm no deprecated `Swipeable` usages remain in the codebase.

**Independent Test**: Run `npx jest components/chores/group-header` from `mobile/` — all tests must pass. Run `grep -r "from 'react-native-gesture-handler'" mobile/components` and confirm no remaining `Swipeable` named imports from the root package.

### Implementation for User Story 3

- [x] T012 [US3] Create `mobile/components/chores/__tests__/group-header.test.tsx`: add a smoke test that renders `<GroupHeader groupId="g1" name="Kitchen" choreCount={3} />` with mocked `useUpdateGroup`, `useDeleteGroup`, and `useRouter` hooks and asserts it renders without throwing
- [x] T013 [US3] Run `npx jest components/chores/group-header` from `mobile/` and confirm the smoke test passes
- [x] T014 [US3] Run `grep -r "from 'react-native-gesture-handler'" mobile/` and confirm no `Swipeable` named import (not `ReanimatedSwipeable`) remains in any file

**Checkpoint**: All three user stories are complete and independently verified.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T015 [P] Run the full test suite (`npx jest` from `mobile/`) and confirm no regressions in other components
- [ ] T016 Run `npx expo start` and perform a final end-to-end walkthrough: create a group, rename it via swipe, invite via swipe, delete via swipe — confirm each operation completes successfully
- [x] T017 Run quickstart.md validation: execute the grep command from `quickstart.md` to confirm zero remaining `Swipeable` root-package imports

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 confirmation
- **User Story 1 (Phase 3)**: Depends on Phase 2 baseline — BLOCKS visual and regression verification
- **User Story 2 (Phase 4)**: Depends on US1 implementation complete (Phase 3)
- **User Story 3 (Phase 5)**: Can start in parallel with US2 after Phase 3 completes
- **Polish (Phase 6)**: Depends on all user stories complete

### User Story Dependencies

- **User Story 1 (P1)**: Core migration — must complete first
- **User Story 2 (P2)**: Visual verification — requires working migration from US1
- **User Story 3 (P3)**: Test coverage — can proceed in parallel with US2 after US1

### Within User Story 1

- T004 → T005 → T006 → T007 (sequential: each step builds on the previous import change)
- T008 runs after T007 (needs all changes present)

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Audit
2. Complete Phase 2: Baseline
3. Complete Phase 3: Migration (T004–T008)
4. **STOP and VALIDATE**: Run app, test swipe actions manually
5. Proceed to US2 and US3 for full acceptance

### Incremental Delivery

1. Phase 1 + 2 → Baseline confirmed
2. Phase 3 (US1) → Migration done, app functional
3. Phase 4 (US2) → Visual acceptance confirmed
4. Phase 5 (US3) → Test coverage added, zero deprecated usages confirmed
5. Phase 6 → Final polish and full regression check

---

## Notes

- Total tasks: 17
- Tasks by user story: US1 = 5 (T004–T008), US2 = 3 (T009–T011), US3 = 3 (T012–T014)
- Parallel opportunities: T009/T010/T011 can overlap with T012 (US2 manual testing while US3 test file is written); T015/T016/T017 in Polish phase
- MVP scope: Phase 1 + 2 + 3 (tasks T001–T008) — delivers a working migration
- No data model or API contracts involved — frontend-only change
