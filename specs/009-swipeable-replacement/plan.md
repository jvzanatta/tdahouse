# Implementation Plan: Swipeable Component Replacement

**Branch**: `009-swipeable-replacement` | **Date**: 2026-05-11 | **Spec**: [spec.md](spec.md)  
**Input**: Feature specification from `/specs/009-swipeable-replacement/spec.md`

## Summary

Replace the deprecated `Swipeable` component from `react-native-gesture-handler` with `ReanimatedSwipeable` (the officially recommended successor, also from `react-native-gesture-handler`). The change affects a single file — `mobile/components/chores/group-header.tsx` — where swipe-to-reveal actions (Invite, Rename, Delete) are implemented on group list headers. The migration is a near-drop-in replacement: the public props (`renderRightActions`, `overshootRight`) are preserved; only the import path, ref type, and `renderRightActions` callback signature change.

## Technical Context

**Language/Version**: TypeScript 5.x — strict mode  
**Primary Dependencies**: react-native-gesture-handler ~2.28.0, react-native-reanimated ~4.1.1  
**Storage**: N/A — no data layer changes  
**Testing**: Jest (unit/component tests)  
**Target Platform**: iOS + Android (React Native + Expo)  
**Project Type**: Mobile app  
**Performance Goals**: 60 fps gesture interactions; no perceptible jank on mid-range devices  
**Constraints**: Single-file change; no backend involvement; no new dependencies required (both libraries already in use)  
**Scale/Scope**: 1 component file; 1 usage site

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clean Code | ✅ Pass | Replacement maintains single-responsibility; file stays well under 300 lines |
| II. TypeScript Strict Mode | ✅ Pass | Ref type must be updated from `Swipeable` to `SwipeableMethods`; no `any` usage introduced |
| III. Architecture Separation | ✅ Pass | Pure component-layer change; no business logic or API contracts affected |
| IV. Testing Discipline | ⚠️ Requires action | No existing tests for `GroupHeader`; a smoke test covering render + swipe actions must be added |
| V. Simplicity (YAGNI) | ✅ Pass | No new abstractions; direct swap of one component for its supported successor |

**Post-design re-check**: All gates pass. The only required action is adding a test (see IV above), which is part of the task list.

## Project Structure

### Documentation (this feature)

```text
specs/009-swipeable-replacement/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── quickstart.md        # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (affected files)

```text
mobile/
└── components/
    └── chores/
        └── group-header.tsx   # Only file requiring changes
```

No new files need to be created in the source tree. Tests live alongside source or in a parallel `__tests__/` directory.

## Complexity Tracking

> No constitution violations requiring justification.
