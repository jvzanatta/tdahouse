# API Contracts: Activity History

**Feature**: `012-activity-history`
**Date**: 2026-05-11

---

## GET /completions/history

Returns a paginated list of chore completions visible to the authenticated user (their own completions plus all completions in groups they belong to), ordered newest first.

### Authentication

`Authorization: Bearer <JWT>` — required. Returns 401 if missing or invalid.

### Query Parameters

| Parameter | Type | Required | Default | Constraints | Description |
|-----------|------|----------|---------|-------------|-------------|
| `cursor` | string | No | — | opaque base64 | Cursor from the previous page's `nextCursor`. Omit for first page. |
| `limit` | integer | No | 20 | 1–50 | Number of items per page. |

### Response 200 — OK

```json
{
  "items": [
    {
      "id": "a1b2c3d4-...",
      "choreName": "Wash dishes",
      "completedBy": "Maria",
      "date": "2026-05-11",
      "createdAt": "2026-05-11T14:32:00.000Z"
    },
    {
      "id": "e5f6a7b8-...",
      "choreName": "Vacuum living room",
      "completedBy": "João",
      "date": "2026-05-10",
      "createdAt": "2026-05-10T09:15:00.000Z"
    }
  ],
  "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTA1LTEwVDA5OjE1OjAwLjAwMFoiLCJpZCI6ImU1ZjZhN2I4LSJ9"
}
```

**`items`**: Array of `HistoryEntry` objects, ordered newest first.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string (UUID) | Unique completion record ID |
| `choreName` | string | Chore name snapshot captured at completion time |
| `completedBy` | string | Completer's display name snapshot (falls back to email if displayName is null) |
| `date` | string (YYYY-MM-DD) | Calendar day the chore was marked complete |
| `createdAt` | string (ISO 8601) | Exact timestamp when the completion record was first created |

**`nextCursor`**: Opaque base64 string to pass as `cursor` on the next request. `null` when there are no more pages.

### Response 200 — Empty History

```json
{
  "items": [],
  "nextCursor": null
}
```

### Response 401 — Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### Response 400 — Bad Request (invalid cursor or limit)

```json
{
  "statusCode": 400,
  "message": "Invalid cursor"
}
```

### Pagination Behaviour

- First page: omit `cursor`.
- Subsequent pages: pass the `nextCursor` value returned by the previous response as the `cursor` param.
- A `nextCursor` of `null` means all completions have been loaded.
- Cursor is stable with respect to new completions added after the first page was fetched — newly added completions appear at the top of the next fresh load, not mid-scroll.

### Visibility Rules

| Completion | Visible? |
|------------|----------|
| User's own completions (personal chore) | ✅ Yes |
| User's own completions (group chore) | ✅ Yes |
| Housemate's completions in a shared group | ✅ Yes |
| Completions in groups the user is NOT a member of | ❌ No |

---

## Modified Endpoint: PUT /chores/:id/completions/:date

**No change to the request/response contract.** Internal implementation change only: when creating a new completion (INSERT path), the service now also captures `choreName` and `completerName` snapshots. The response shape is unchanged.

---

## Shared Types Reference

```typescript
// shared/types/history.ts

interface HistoryEntry {
  id: string;
  choreName: string;
  completedBy: string;
  date: string;        // YYYY-MM-DD
  createdAt: string;   // ISO 8601
}

interface HistoryPage {
  items: HistoryEntry[];
  nextCursor: string | null;
}

interface HistoryQueryDto {
  cursor?: string;
  limit?: number;
}
```
