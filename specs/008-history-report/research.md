# Research: Task History Report Download (008-history-report)

**Date**: 2026-05-09
**Branch**: `008-history-report`

---

## 1. CSV Generation Strategy

**Decision**: Hand-roll CSV on the **frontend** from JSON returned by the API.

**Rationale**: The report has exactly 4 columns (Date, Chore, Status, Group). Building a CSV string with string template literals is ~5 lines of code and introduces zero dependencies. Having the backend return `HistoryReportRow[]` JSON keeps the API consistent with every other endpoint in the project and avoids `Content-Type: text/csv` negotiation complexity.

**Alternatives considered**:
- Backend generates CSV with `csv-stringify` → adds a dependency for a 4-column file; breaks REST consistency (all other endpoints return JSON).
- Backend generates CSV and streams it → over-engineered for a personal household app with at most a few hundred rows.
- `fast-csv` on frontend → not available in React Native bundle; unnecessary.

---

## 2. File Sharing on React Native / Expo

**Decision**: Install `expo-file-system` + `expo-sharing`. Write CSV to a temporary file, then open the native share sheet.

**Rationale**: Both are official Expo SDK packages maintained by the Expo team. `expo-file-system` provides `FileSystem.writeAsStringAsync` to write the CSV to the device's cache directory. `expo-sharing` provides `Sharing.shareAsync` which opens the native iOS/Android share sheet. This is the idiomatic Expo pattern for file export.

**Neither package is currently installed** — both must be added (`expo install expo-file-system expo-sharing`).

**Alternatives considered**:
- `react-native-share` (third-party) → not managed by Expo; risk of native linking issues with EAS Build.
- `Linking.openURL` with a `data:` URL → not supported for file download on iOS.

---

## 3. Date Arithmetic for "6 Months Ago"

**Decision**: Pure JavaScript `Date` arithmetic — no library dependency.

**Rationale**: The calculation is a single subtraction: `new Date()` → set month to `month - 6`, let JS handle overflow naturally (e.g., Aug 31 → Feb 28/29). This is well-understood and requires zero new packages.

```typescript
function sixMonthsAgo(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 6);
  return d.toISOString().slice(0, 10);
}
```

Edge case: months with fewer days than the start month. JS `Date.setMonth` naturally rolls to the last day of the target month (e.g., March 31 → September 30), which is the correct intuitive behaviour.

**Alternatives considered**:
- `date-fns/subMonths` → not installed; adds ~3KB for a one-liner; YAGNI.

---

## 4. Scheduled Occurrence Expansion Algorithm

**Decision**: Iterate over every calendar day in the window; for each day, check each chore's `recurringDays`. Bulk-query all `chore_completions` in a single DB call.

**Rationale**: 6 months ≈ 182 days. A personal household app has at most ~30 chores. That's ~5,460 in-memory comparisons — negligible. Two DB queries total (chores + completions) keeps the implementation simple and avoids N+1.

**Algorithm**:
```
1. Fetch all chores for user (personal + group member), LEFT JOIN group for name
2. Fetch all chore_completions WHERE choreId IN (chore IDs) AND date BETWEEN startDate AND today
3. Build Map<`${choreId}|${date}`, boolean> from completions
4. Iterate day from startDate to today (inclusive):
   a. Compute weekday (MONDAY…SUNDAY)
   b. For each chore: if weekday ∈ chore.recurringDays → emit row
      - status = map.get(`${choreId}|${date}`) ?? 'missed'
      - If map entry exists and value is false → 'missed'; true → 'completed'
5. Sort rows by date DESC
6. Return HistoryReportRow[]
```

**Alternatives considered**:
- Query by date range and JOIN recurringDays → complex SQL with array-contains on each date's weekday; harder to test and maintain.
- Stored procedure → violates simplicity principle; over-engineered for this scale.

---

## 5. API Shape

**Decision**: `GET /api/v1/reports/history` returns `HistoryReportRow[]` as JSON. No query parameters. Window is always `[today - 6 months, today]` server-side.

**Rationale**: Consistent with all other endpoints. Frontend converts JSON → CSV string → temp file → share sheet. Backend stays simple and cacheable.

**Response shape**:
```json
[
  { "date": "2026-05-09", "choreName": "Dishes", "status": "completed", "group": "Kitchen" },
  { "date": "2026-05-08", "choreName": "Sweep", "status": "missed", "group": "" }
]
```

---

## 6. Icon for History Button

**Decision**: Use `Ionicons` `time-outline` from `@expo/vector-icons` (already installed). Place button in the home screen header area (top-right corner), not as a second FAB, to avoid visual crowding.

**Rationale**: `@expo/vector-icons` is already in the project. `time-outline` communicates "history" universally. Placing it in the header follows standard mobile UX patterns (e.g., notification bells, profile icons in app headers).
