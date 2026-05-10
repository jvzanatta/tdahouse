# Data Model: Task History Report Download (008-history-report)

**Date**: 2026-05-09

---

## Database Changes

**None.** The report is a computed view of existing data. No new tables, columns, or migrations are required.

Existing entities used:
- `chores` — provides `id`, `name`, `recurringDays`, `userId`, `groupId`
- `chore_completions` — provides `choreId`, `date`, `completed` (boolean)
- `groups` — provides `id`, `name` (for the Group column)
- `user_group` — filters which group chores the user can see

---

## New Shared Type

**File**: `shared/types/report.ts`

```typescript
export type ChoreStatus = 'completed' | 'missed';

export interface HistoryReportRow {
  date: string;       // YYYY-MM-DD, ISO 8601
  choreName: string;
  status: ChoreStatus;
  group: string;      // empty string for personal chores; group name for group chores
}
```

---

## Computed Report Logic

### Window
- `startDate` = today − 6 months (same calendar day, JS `Date.setMonth`)
- `endDate` = today (inclusive)

### Row generation (backend service)

For each calendar date `d` in `[startDate, endDate]`:
- Compute weekday of `d`
- For each chore `c` where `c.recurringDays` includes that weekday:
  - Look up `chore_completions` entry for `(c.id, d)`
  - `status`:
    - Record exists and `completed = true` → `'completed'`
    - Record exists and `completed = false` → `'missed'`
    - No record → `'missed'`
  - `group`: `c.group?.name ?? ''`
- Emit `HistoryReportRow { date, choreName: c.name, status, group }`

### Ordering
Rows sorted by `date` descending (most recent first).

### Empty result
If no rows are emitted (user has no chores or no scheduled occurrences in window), the backend returns an empty array `[]`. The frontend shows an informative message instead of building an empty CSV.

---

## CSV Column Mapping

| CSV Column | Source field | Example |
|------------|--------------|---------|
| `Date` | `HistoryReportRow.date` | `2026-05-09` |
| `Chore` | `HistoryReportRow.choreName` | `Dishes` |
| `Status` | `HistoryReportRow.status` | `completed` |
| `Group` | `HistoryReportRow.group` | `Kitchen` (or empty) |

CSV format: UTF-8, comma-delimited, header row included, values quoted only if they contain commas or quotes.
