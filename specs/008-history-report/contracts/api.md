# API Contract: Task History Report Download (008-history-report)

**Base URL**: `/api/v1`
**Auth**: All endpoints require `Authorization: Bearer <jwt>` header.

---

## GET /reports/history

Returns the authenticated user's chore history for the last 6 calendar months as a JSON array, ordered by date descending. Window is computed server-side; no query parameters accepted.

### Request

```
GET /api/v1/reports/history
Authorization: Bearer <token>
```

No request body. No query parameters.

### Response — 200 OK

```json
[
  {
    "date": "2026-05-09",
    "choreName": "Dishes",
    "status": "completed",
    "group": "Kitchen"
  },
  {
    "date": "2026-05-09",
    "choreName": "Sweep",
    "status": "missed",
    "group": ""
  },
  {
    "date": "2026-05-08",
    "choreName": "Laundry",
    "status": "completed",
    "group": ""
  }
]
```

**Empty result** (no chore history in window):
```json
[]
```

### Response Schema

```typescript
type ChoreStatus = 'completed' | 'missed';

interface HistoryReportRow {
  date: string;       // YYYY-MM-DD
  choreName: string;  // max 100 chars
  status: ChoreStatus;
  group: string;      // '' for personal chores; group name (max 50 chars) for group chores
}

type Response = HistoryReportRow[]; // sorted by date DESC
```

### Error Responses

| Status | Condition |
|--------|-----------|
| `401 Unauthorized` | Missing or invalid JWT |
| `500 Internal Server Error` | Unexpected server failure |

### Notes

- The 6-month window is always `[today − 6 months, today]` inclusive, computed at request time.
- Only chores the user owns (personal) or belongs to (group member) are included.
- Past occurrences with no `chore_completion` record are treated as `missed`.
- The response never returns future dates.
