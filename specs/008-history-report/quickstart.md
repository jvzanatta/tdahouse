# Quickstart: Task History Report Download (008-history-report)

**Branch**: `008-history-report`
**Spec**: `specs/008-history-report/spec.md`
**API contract**: `specs/008-history-report/contracts/api.md`
**Data model**: `specs/008-history-report/data-model.md`

---

## What This Feature Does

Adds a history icon button to the home screen header. When tapped, it calls `GET /api/v1/reports/history`, converts the JSON response to a CSV file, and opens the device's native share sheet so the user can save or share the file.

---

## New Files

### Backend
```
backend/src/reports/
├── reports.module.ts
├── reports.controller.ts      GET /reports/history
├── reports.service.ts         date-expansion + row assembly
└── reports.service.spec.ts
```

### Shared
```
shared/types/report.ts         HistoryReportRow, ChoreStatus
```

### Mobile
```
mobile/hooks/use-history-report.ts    fetches report, builds CSV, triggers share
```

### Modified files
- `backend/src/app.module.ts` — import `ReportsModule`
- `mobile/app/(tabs)/index.tsx` — add history icon button to header
- `shared/types/` — add `report.ts` (also check tsconfig paths if needed)

---

## New Packages Required (Mobile)

```bash
cd mobile && npx expo install expo-file-system expo-sharing
```

---

## Key Implementation Notes

### Date expansion (backend service)

The core complexity is generating all scheduled occurrences without querying the DB per-date:

```typescript
// 1. Compute window
const today = new Date();
const start = new Date(today);
start.setMonth(start.getMonth() - 6);

// 2. Fetch chores (personal + group) with group name
const chores = await choresRepo.createQueryBuilder('c')
  .leftJoinAndSelect('c.group', 'g')
  .where('(c.userId = :uid AND c.groupId IS NULL) OR ...')
  .getMany();

// 3. Fetch completions for chore IDs in window
const completions = await completionsRepo.createQueryBuilder('cc')
  .where('cc.choreId IN (:...ids)', { ids: chores.map(c => c.id) })
  .andWhere('cc.date BETWEEN :start AND :end', { ... })
  .getMany();

// 4. Build lookup map
const map = new Map(completions.map(cc => [`${cc.choreId}|${cc.date}`, cc.completed]));

// 5. Iterate dates
const rows: HistoryReportRow[] = [];
const cursor = new Date(start);
while (cursor <= today) {
  const dateStr = cursor.toISOString().slice(0, 10);
  const weekday = WEEKDAY_MAP[cursor.getDay()];
  for (const chore of chores) {
    if (chore.recurringDays.includes(weekday)) {
      const completed = map.get(`${chore.id}|${dateStr}`);
      rows.push({
        date: dateStr,
        choreName: chore.name,
        status: completed === true ? 'completed' : 'missed',
        group: chore.group?.name ?? '',
      });
    }
  }
  cursor.setDate(cursor.getDate() + 1);
}
rows.sort((a, b) => b.date.localeCompare(a.date));
```

### CSV serialization (mobile hook)

```typescript
function escapeCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toCsv(rows: HistoryReportRow[]): string {
  const header = 'Date,Chore,Status,Group';
  const body = rows.map(r =>
    [r.date, r.choreName, r.status, r.group].map(escapeCell).join(',')
  ).join('\n');
  return `${header}\n${body}`;
}
```

### File share flow (mobile hook)

```typescript
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const csv = toCsv(rows);
const uri = FileSystem.cacheDirectory + 'chore-history.csv';
await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Save chore history' });
```

---

## Testing Checklist

**Backend unit tests** (`reports.service.spec.ts`):
- [ ] Chore scheduled on a weekday that falls in window → row emitted
- [ ] Chore NOT scheduled on a weekday → no row for that date
- [ ] Completion record `completed=true` → status `'completed'`
- [ ] Completion record `completed=false` → status `'missed'`
- [ ] No completion record → status `'missed'`
- [ ] Group chore → `group` field populated with group name
- [ ] Personal chore → `group` field is empty string
- [ ] Rows sorted by date DESC
- [ ] Date exactly on boundary (startDate and today) → included
- [ ] Empty chores list → returns []

**Backend integration test** (`reports.controller.spec.ts`):
- [ ] `GET /reports/history` with valid JWT → 200 with array
- [ ] `GET /reports/history` without JWT → 401

**Mobile**:
- [ ] Tap history icon → loading indicator appears
- [ ] Empty history → informative message shown (no share sheet)
- [ ] Non-empty history → share sheet opens with CSV file
- [ ] History icon visible without scrolling on home screen
