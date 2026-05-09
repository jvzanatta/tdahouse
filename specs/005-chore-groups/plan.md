# Implementation Plan: Chore Groups

**Branch**: `005-chore-groups` | **Date**: 2026-05-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/005-chore-groups/spec.md`

## Summary

Users can create named groups to organize their chores by context (e.g., Casa, Trabalho, Família). The chore list displays a pinned personal section at the top followed by collapsible named group sections; group headers support swipe-to-reveal Rename and Delete actions. Implementation adds a `Group` entity to the backend, a nullable `groupId` FK on `Chore`, four new REST endpoints, a new `useGroups` hook on mobile, and new UI components (`GroupHeader`, `GroupSection`) built with the existing `react-native-gesture-handler`/`reanimated` stack.

## Technical Context

**Language/Version**: TypeScript 5.7 (backend), TypeScript 5.9 (mobile) — strict mode throughout
**Primary Dependencies**: NestJS + TypeORM 0.3.28 (backend); Expo 54 + React Native 0.81.5 + TanStack Query v5 + RNGH 2.28 + Reanimated 4.1 (mobile)
**Storage**: PostgreSQL 16 via TypeORM; AsyncStorage for collapse state (device-local)
**Testing**: Jest (backend unit + integration); Jest + React Native Testing Library (mobile)
**Target Platform**: iOS + Android (mobile); Node.js server (backend)
**Project Type**: Mobile app + REST API
**Performance Goals**: Group section collapse/expand ≤300ms (SC-003); group creation ≤30s end-to-end (SC-001)
**Constraints**: Files ≤300 lines; no `any`; strict TypeScript; shared types in `shared/types/`
**Scale/Scope**: Unlimited groups per user; household-scale (~5–20 groups typical)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Clean Code — files ≤300 lines, single responsibility | ✅ Pass | Groups module splits into entity / service / controller / module files; each ≤300 lines |
| I. Clean Code — no dead code | ✅ Pass | All new code is purpose-built; no speculative exports |
| II. TypeScript strict mode | ✅ Pass | `strict: true` already in both tsconfigs; all new types explicit, no `any` |
| III. Architecture Separation — frontend via API only | ✅ Pass | Mobile uses `useGroups` hook → `api.ts` fetch layer; no direct DB access |
| III. Architecture Separation — shared types in one place | ✅ Pass | `shared/types/group.ts` (new); `shared/types/chore.ts` updated; no duplication |
| IV. Testing Discipline — unit tests for service layer | ✅ Pass | `groups.service.spec.ts` required |
| IV. Testing Discipline — integration tests for all endpoints | ✅ Pass | `groups.controller.spec.ts` (or e2e) required for all 4 new endpoints |
| V. Simplicity (YAGNI) — no speculative abstractions | ✅ Pass | No drag-reorder, no cross-device sync, no bulk operations in v1 |

**Post-design re-check**: No violations introduced in Phase 1 design. No Complexity Tracking entries required.

## Project Structure

### Documentation (this feature)

```text
specs/005-chore-groups/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/
│   └── api.md           ← Phase 1 output
└── tasks.md             ← Phase 2 output (/speckit-tasks)
```

### Source Code

```text
backend/
├── src/
│   ├── groups/
│   │   ├── group.entity.ts
│   │   ├── groups.service.ts
│   │   ├── groups.service.spec.ts
│   │   ├── groups.controller.ts
│   │   ├── groups.controller.spec.ts
│   │   └── groups.module.ts
│   ├── chores/
│   │   ├── chore.entity.ts          ← add groupId FK + relation
│   │   ├── chores.service.ts        ← add groupId to create/update; include groupId in findForDate
│   │   └── chores.controller.ts     ← (no endpoint changes needed; dto changes)
│   └── migrations/
│       └── <timestamp>-AddChoreGroups.ts

shared/
└── types/
    ├── group.ts                     ← NEW: Group, CreateGroupDto, UpdateGroupDto
    └── chore.ts                     ← UPDATED: add groupId to ChoreWithCompletion, CreateChoreDto, UpdateChoreDto

mobile/
├── services/
│   └── groups-storage.ts            ← AsyncStorage collapse state helpers
├── hooks/
│   └── use-groups.ts                ← TanStack Query hooks for groups CRUD
└── components/
│   └── chores/
│       ├── group-header.tsx         ← Swipeable header (Rename/Delete swipe actions)
│       ├── group-section.tsx        ← Collapsible section (header + chore list)
│       └── chore-list.tsx           ← UPDATED: render personal + group sections
└── app/
    ├── (tabs)/
    │   └── index.tsx                ← UPDATED: add "New Group" button
    ├── group/
    │   └── create.tsx               ← NEW: create group screen
    └── chore/
        ├── create.tsx               ← UPDATED: add group picker
        └── [id]/
            └── edit.tsx             ← UPDATED: add group picker
```

## Complexity Tracking

> No constitution violations — table not required.
