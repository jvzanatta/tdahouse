# Implementation Plan: Activity History

**Branch**: `012-activity-history` | **Date**: 2026-05-11 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/012-activity-history/spec.md`

## Summary

Display a reverse-chronological, group-aware list of chore completions on the second tab, grouped by date with infinite scroll. The backend adds `choreName`/`completerName` snapshots and a `createdAt` column to `chore_completions`, makes `choreId` nullable (SET NULL on delete, replacing CASCADE), and exposes `GET /completions/history` with opaque cursor pagination. The mobile side replaces the Profile tab with a History tab; Profile/Sign Out moves to a header icon on the Home screen navigating to a stack modal.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)
**Primary Dependencies**: NestJS 10, TypeORM 0.3, Expo SDK 51, TanStack Query v5, React Native FlatList
**Storage**: PostgreSQL 16
**Testing**: Jest (unit + integration)
**Target Platform**: iOS + Android (Expo managed workflow)
**Project Type**: Mobile app + REST API
**Performance Goals**: Initial history page ≤ 2 s; next-page append ≤ 1 s
**Constraints**: Cursor-based pagination (stable on concurrent inserts); offline graceful degradation; TypeScript strict mode throughout
**Scale/Scope**: Personal household (≤ 10 users per group); history length unbounded

## Constitution Check

| Gate | Status | Notes |
|------|--------|-------|
| `strict: true` in all tsconfig files | ✅ PASS | Inherited from existing tsconfigs |
| No `any` types | ✅ PASS | All new types explicit in `shared/types/history.ts` |
| Architecture separation (no business logic in UI) | ✅ PASS | Query logic in service; hooks abstract API; components only render |
| Shared types in `shared/types/` | ✅ PASS | New `shared/types/history.ts` |
| Tests for all non-trivial logic | ✅ PASS | Service unit tests + controller integration tests planned |
| Files ≤ 300 lines | ✅ PASS | Components split: list, item, separator |
| No dead code | ✅ PASS | `explore.tsx` repurposed (deleted + replaced), not kept |
| YAGNI | ✅ PASS | FlatList over FlashList; no server-side date grouping |

**Gate result: PASS — proceed to implementation.**

## Project Structure

### Documentation (this feature)

```text
specs/012-activity-history/
├── plan.md          ← this file
├── research.md      ✅ Phase 0 output
├── data-model.md    ✅ Phase 1 output
├── quickstart.md    ✅ Phase 1 output
├── contracts/
│   └── api.md       ✅ Phase 1 output
└── tasks.md         ← /speckit-tasks output
```

### Source Code Changes

```text
backend/
└── src/
    ├── completions/
    │   ├── chore-completion.entity.ts    ← add choreName, completerName, createdAt; nullable choreId; SET NULL FK
    │   ├── completions.service.ts        ← update upsert() to snapshot name+completer; add getHistory()
    │   ├── completions.controller.ts     ← add GET /completions/history
    │   └── completions.module.ts         ← add UsersModule import for completerName lookup
    └── migrations/
        └── <timestamp>-AddHistorySnapshots.ts  ← new migration (see data-model.md for steps)

shared/
└── types/
    └── history.ts    ← new: HistoryEntry, HistoryPage, HistoryQueryDto

mobile/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx     ← replace 'explore' tab with 'history' tab; add header profile icon to Home
│   │   ├── history.tsx     ← new screen (replaces explore.tsx which is deleted)
│   │   └── index.tsx       ← add profile icon button navigating to /profile
│   └── profile.tsx         ← new stack screen with displayName, email, Sign Out (moved from explore.tsx)
├── hooks/
│   └── use-history.ts      ← new: useActivityHistory() using useInfiniteQuery
├── services/
│   └── history.ts          ← new: fetchHistoryPage(cursor?, limit?) → HistoryPage
└── components/
    └── history/
        ├── history-list.tsx      ← FlatList wrapper with onEndReached + date-group interleaving
        ├── history-item.tsx      ← single completion row (choreName, completedBy, time)
        └── date-separator.tsx    ← date header label between day groups
```

### Files Deleted

```text
mobile/app/(tabs)/explore.tsx   ← replaced by history.tsx + app/profile.tsx
```

## Complexity Tracking

No constitution violations — Complexity Tracking table not required.
