# API Contract Changes: Chore Alarm Notifications

**Branch**: `007-chore-alarm` | **Date**: 2026-05-09

No new endpoints. All changes are additions to the existing chore endpoints.

---

## Modified: `POST /chores` — Create Chore

**Change**: `alarmTime` is now an accepted optional field in the request body.

### Request Body (additions only)

```json
{
  "name": "Laundry",
  "recurringDays": ["MONDAY", "THURSDAY"],
  "groupId": null,
  "alarmTime": "07:30"
}
```

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `alarmTime` | `string \| null` | No | Format `HH:MM` (24-hour). Must be `null` if `groupId` is not null. Validated regex: `/^([01]\d\|2[0-3]):[0-5]\d$/`. |

### Error Cases (additions)

| Status | Condition |
|--------|-----------|
| 400 Bad Request | `alarmTime` format invalid (not `HH:MM`) |
| 400 Bad Request | `alarmTime` is non-null while `groupId` is also non-null |

---

## Modified: `PATCH /chores/:id` — Update Chore

**Change**: `alarmTime` is now an accepted optional field.

### Request Body (additions only)

```json
{
  "alarmTime": "08:00"
}
```

Same field constraints as `POST /chores`.

**Special behaviour**: If `groupId` is being set to a non-null value in the same request, `alarmTime` is automatically coerced to `null` regardless of what was sent. This enforces FR-012 without requiring the client to explicitly clear the alarm.

---

## Modified: `GET /chores?date=YYYY-MM-DD` — List Chores for Date

**Change**: `alarmTime` is now included in each item of the response array.

### Response Body (additions only)

```json
[
  {
    "id": "uuid",
    "userId": "uuid",
    "name": "Laundry",
    "recurringDays": ["MONDAY", "THURSDAY"],
    "groupId": null,
    "completedOnDate": false,
    "alarmTime": "07:30"
  }
]
```

| Field | Type | Notes |
|-------|------|-------|
| `alarmTime` | `string \| null` | `"HH:MM"` or `null`. Always `null` for group chores. |

---

## Alarm Scheduling (Client-Side Only)

The scheduling of device notifications is entirely client-side. The backend stores and returns `alarmTime`; the mobile app reads it and manages local OS notifications. No new backend endpoints are needed for alarm management.

### Client Responsibilities

1. On chore list load: read `alarmTime` from each chore and ensure the next 5 occurrences are scheduled.
2. On `POST /chores` or `PATCH /chores/:id` success: cancel old scheduled notifications for that chore, reschedule with the new `alarmTime`.
3. On chore completion (`PUT /chores/:id/completions/:date`): cancel the alarm for that specific date.
4. On `DELETE /chores/:id` success: cancel all scheduled notifications for that chore.
5. On app foreground: clean up stale (past-date) notification IDs and schedule any missing upcoming occurrences.
