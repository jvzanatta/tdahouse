# API Contract: Weekly Chore List

**Version**: v1 | **Base URL**: `http://localhost:3000/api/v1` (dev)
**Auth**: Bearer JWT in `Authorization` header for all endpoints except `/auth/*`
**Content-Type**: `application/json`

---

## Auth

### POST /auth/register

Create a new user account.

**Request body**:
```json
{
  "email": "user@example.com",
  "password": "minimum8chars"
}
```

**Response 201**:
```json
{
  "accessToken": "<jwt>",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "sortPreference": "CREATION_ORDER"
  }
}
```

**Errors**: `400` invalid email or password too short | `409` email already registered

---

### POST /auth/login

Authenticate and receive a JWT.

**Request body**:
```json
{
  "email": "user@example.com",
  "password": "password"
}
```

**Response 200**:
```json
{
  "accessToken": "<jwt>",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "sortPreference": "CREATION_ORDER"
  }
}
```

**Errors**: `401` invalid credentials

---

## Users

### GET /users/me

Return the authenticated user's profile and preferences.

**Response 200**:
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "sortPreference": "CREATION_ORDER"
}
```

---

### PATCH /users/me

Update user preferences (sort preference).

**Request body**:
```json
{
  "sortPreference": "ALPHABETICAL"
}
```

**Response 200**: Updated `UserProfile` (same shape as `GET /users/me`).

**Errors**: `400` invalid `sortPreference` value

---

## Chores

### GET /chores?date=YYYY-MM-DD

Return all chores scheduled for the given date, each annotated with that day's completion
status. `date` is required.

**Query params**:
- `date` (required): ISO date string `YYYY-MM-DD` — the day to display.

**Response 200**:
```json
[
  {
    "id": "uuid",
    "userId": "uuid",
    "name": "Laundry",
    "recurringDays": ["MONDAY", "THURSDAY"],
    "createdAt": "2026-05-07T00:00:00.000Z",
    "completedOnDate": false
  }
]
```

The array is sorted by `createdAt ASC` (creation order) or `name ASC` (alphabetical)
according to the authenticated user's `sortPreference`.

**Errors**: `400` missing or invalid `date` param

---

### POST /chores

Create a new chore for the authenticated user.

**Request body**:
```json
{
  "name": "Do the dishes",
  "recurringDays": ["MONDAY", "WEDNESDAY", "FRIDAY"]
}
```

**Response 201**:
```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "Do the dishes",
  "recurringDays": ["MONDAY", "WEDNESDAY", "FRIDAY"],
  "createdAt": "2026-05-07T12:00:00.000Z"
}
```

**Errors**: `400` empty name | `400` name > 100 chars | `400` no days selected | `400` invalid weekday value

---

### PATCH /chores/:id

Update an existing chore's name and/or recurring days. Partial updates are supported.

**Request body** (all fields optional, at least one required):
```json
{
  "name": "Laundry (delicates)",
  "recurringDays": ["MONDAY"]
}
```

**Response 200**: Updated chore (same shape as `POST /chores` response).

**Errors**: `400` validation failures | `403` chore belongs to different user | `404` chore not found

---

### DELETE /chores/:id

Permanently delete a chore and all its future occurrences. Past completion records are
retained in the database but will no longer be navigable through the UI.

**Response 204**: No body.

**Errors**: `403` chore belongs to different user | `404` chore not found

---

## Completions

### PUT /chores/:id/completions/:date

Upsert the completion status for a specific chore on a specific date.
`date` format: `YYYY-MM-DD`.

**Request body**:
```json
{
  "completed": true
}
```

**Response 200**:
```json
{
  "choreId": "uuid",
  "date": "2026-05-07",
  "completed": true
}
```

**Errors**: `400` invalid date format | `403` chore belongs to different user | `404` chore not found

---

## Error Response Shape

All error responses follow this shape:

```json
{
  "statusCode": 400,
  "message": "name must not be empty",
  "error": "Bad Request"
}
```

---

## Notes

- All timestamps are ISO-8601 UTC strings.
- `date` fields in completion records are `YYYY-MM-DD` (date only, no time).
- Chore ownership is always scoped to the JWT's `sub` claim; no cross-user access is possible.
- The API does not paginate chore lists; the practical limit (personal chores per user) does
  not warrant pagination at MVP scale.
