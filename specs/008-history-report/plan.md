# Implementation Plan: Task History Report Download

**Branch**: `008-history-report` | **Date**: 2026-05-09 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/008-history-report/spec.md`

## Summary

Users tap a history icon button on the home screen to receive a CSV download of their last 6 months of chore history (completed and missed). The backend computes the report by expanding each chore's `recurringDays` into concrete scheduled dates, cross-referencing with `chore_completions`, and returning `HistoryReportRow[]` as JSON. The mobile app serialises the JSON to CSV, writes it to a temp file, and opens the native share sheet. No DB migration is required.

## Technical Context

**Language/Version**: TypeScript 5.x strict mode (frontend and backend)
**Primary Dependencies**: NestJS 11 (backend), React Native + Expo 54 (mobile), TypeORM 0.3 + PostgreSQL 16
**Storage**: PostgreSQL — no schema changes; computed from existing `chores`, `chore_completions`, `groups`, `user_group` tables
**Testing**: Jest (backend unit + integration), jest-expo (mobile)
**Target Platform**: iOS + Android (React Native / Expo), Node.js (backend)
**Performance Goals**: Report generated and share sheet open in under 10 seconds for 6 months of data
**Constraints**: CSV format only; 6-month window fixed (non-configurable); no new DB tables
**Scale/Scope**: Personal household app — at most ~30 chores × 182 days ≈ 5,460 in-memory comparisons

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| TypeScript strict mode everywhere | ✅ PASS | `strict: true` already in all tsconfigs; new files inherit |
| No `any` — use `unknown` + narrowing | ✅ PASS | All new types fully typed; `HistoryReportRow` in shared types |
| Architecture separation (API-only comms) | ✅ PASS | Frontend calls `GET /reports/history`, receives JSON; no direct DB access from mobile |
| Business logic in service layer, not UI | ✅ PASS | Date expansion + row assembly in `ReportsService`; CSV build in hook |
| Shared types in one package | ✅ PASS | New `shared/types/report.ts` — no duplication |
| Files ≤ 300 lines | ✅ PASS | `reports.service.ts` estimated ~150 lines; all other files well under limit |
| Tests for all non-trivial logic | ✅ PASS | Unit tests for service (date expansion, status resolution); integration test for endpoint |
| YAGNI — no speculative abstractions | ✅ PASS | No library added for CSV (hand-rolled); no library for date math (pure JS) |

**No violations. No Complexity Tracking entries needed.**

## Project Structure

### Documentation (this feature)

```text
specs/008-history-report/
├── plan.md              ← this file
├── research.md          ✅ created
├── data-model.md        ✅ created
├── quickstart.md        ✅ created
├── contracts/
│   └── api.md           ✅ created
└── tasks.md             (created by /speckit-tasks)
```

### Source Code

```text
backend/
├── src/
│   ├── reports/                    ← NEW module
│   │   ├── reports.module.ts
│   │   ├── reports.controller.ts
│   │   ├── reports.service.ts
│   │   └── reports.service.spec.ts
│   └── app.module.ts               ← MODIFIED (import ReportsModule)

shared/
└── types/
    └── report.ts                   ← NEW (HistoryReportRow, ChoreStatus)

mobile/
├── hooks/
│   └── use-history-report.ts       ← NEW (fetch + CSV + share)
└── app/(tabs)/index.tsx            ← MODIFIED (add history icon button)
```

**Structure Decision**: Mobile + API (Option 3). Backend adds a new NestJS module at `backend/src/reports/`. Mobile adds one new hook and modifies the home screen. No standalone frontend directory — Expo app lives at `mobile/`.

## Phase 0: Research

All unknowns resolved. See `research.md` for full decisions and rationale.

| Unknown | Decision |
|---------|----------|
| CSV generation library | Hand-roll on frontend (4 columns, YAGNI) |
| File sharing on React Native | `expo-file-system` + `expo-sharing` (install required) |
| Date arithmetic library | Pure JS `Date.setMonth` (no library) |
| Scheduled occurrence expansion | In-memory day iteration; 2 DB queries total |
| API response format | JSON `HistoryReportRow[]` (consistent with existing endpoints) |
| History button placement | Ionicons `time-outline` in home screen header, top-right |

## Phase 1: Design & Contracts

### New Shared Type

**`shared/types/report.ts`**:
```typescript
export type ChoreStatus = 'completed' | 'missed';

export interface HistoryReportRow {
  date: string;       // YYYY-MM-DD
  choreName: string;
  status: ChoreStatus;
  group: string;      // '' for personal, group name for group chores
}
```

### API Contract

`GET /api/v1/reports/history` — returns `HistoryReportRow[]`, sorted date DESC. Auth required. Full contract in `contracts/api.md`.

### Backend: ReportsService

Core method `getHistory(userId: string): Promise<HistoryReportRow[]>`:
1. Compute `startDate` = today − 6 months; `endDate` = today
2. Query `chores` with `LEFT JOIN group` for personal + group-member chores
3. Bulk-query `chore_completions` for those chore IDs in date window
4. Build `Map<"${choreId}|${date}", boolean>` from completions
5. Iterate each calendar day in window; for each chore scheduled that weekday → emit row
6. Sort rows by date DESC; return

### Backend: ReportsController

Single handler for `GET /reports/history` — delegates to `ReportsService.getHistory`. Uses existing `JwtAuthGuard` (global on the app).

### Mobile: useHistoryReport Hook

`use-history-report.ts` exports:
- `downloadHistoryReport(): Promise<void>` — async function that calls the API, converts to CSV, writes temp file, opens share sheet, handles empty-result and error states
- `isGenerating: boolean` — loading state to disable button during generation

### Mobile: Home Screen Modification

`index.tsx` gains a TouchableOpacity in the top-right of the screen (header area) with the `time-outline` Ionicons icon. Tapping calls `downloadHistoryReport()`. Shows `ActivityIndicator` during generation. Shows `Alert` on empty result or error.
